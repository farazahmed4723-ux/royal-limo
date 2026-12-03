// Modular Toll Pricing Provider Hierarchy for Royal 12 Limo
// Strict Priority Order (never sums estimates from multiple providers; never treats unavailable as $0):
//   1. Validated TollGuru Toll API v2 for the EXACT route polyline
//   2. Google Routes API travelAdvisory.tollInfo (ONLY when verified for vehicle class & 407 ETR coverage)
//   3. Official 407 ETR Rate Engine (version-controlled, effective-dated 2026 & 2027 published tables)
//   4. Manual Admin Verification ("407 Express Route — Toll price pending confirmation.")

import {
  calculateOfficial407TollFromPolyline,
  Official407CalculationResult,
} from "./toll407Rates";
import {
  getTollRouteSettings,
  logTollProviderError,
  TollProviderId,
  TollRouteSettings,
  VehicleTollClassificationConfig,
} from "./tollSettingsStore";
import { VehicleCategory, roundCurrency } from "./pricing";
import {
  fetchWithTimeoutAndRetry,
  getCachedValue,
  recordApiUsage,
  setCachedValue,
} from "./rateLimit";

export interface GoogleTollInfoRaw {
  estimatedPrice?: Array<{
    currencyCode?: string;
    units?: string;
    nanos?: number;
  }>;
}

export interface TollEstimateResult {
  status: "verified" | "no_407_etr" | "pending_confirmation";
  uses407Etr: boolean;
  uses407EastTollFree: boolean;
  tollFree407EastKm: number;
  total407EtrKm: number;
  estimatedTollCad: number | null; // null when status === "pending_confirmation" — NEVER $0 when unknown!
  provider: TollProviderId;
  providerLabel: string;
  rateVersion: string | null;
  rateSourceUrl: string | null;
  rateLastVerifiedDate: string | null;
  vehicleClass: VehicleTollClassificationConfig;
  hasTransponder: boolean;
  breakdownSummary: string;
  officialAnalysis?: Official407CalculationResult;
  pendingMessage?: string;
  providerAttempts: Array<{ provider: TollProviderId; outcome: string }>;
}

/**
 * Tier 1: Query TollGuru Toll API v2 for the EXACT route polyline.
 * Docs: https://tollguru.com/toll-api-docs
 * Endpoint: POST https://apis.tollguru.com/toll/v2/complete-polyline-from-mapping-service
 */
async function queryTollGuruExactPolyline(params: {
  encodedPolyline: string;
  departureTimeIso: string;
  vehicleConfig: VehicleTollClassificationConfig;
  origin?: string;
  destination?: string;
}): Promise<{
  ok: boolean;
  tollCad?: number;
  summary?: string;
  error?: string;
}> {
  const apiKey = process.env.TOLLGURU_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "TOLLGURU_API_KEY not configured" };
  }

  // If vehicle classification is unknown, refuse to guess with TollGuru
  if (params.vehicleConfig.official407Class === "unknown") {
    return { ok: false, error: "Vehicle toll classification is unknown" };
  }

  const cacheKey = `tollguru:${params.vehicleConfig.tollGuruVehicleType}:${params.vehicleConfig.transponderInstalled ? "tag" : "plate"}:${params.departureTimeIso.slice(0, 16)}:${params.encodedPolyline.slice(0, 48)}:${params.encodedPolyline.length}`;
  const cached = getCachedValue<{ tollCad: number; summary: string }>(cacheKey);
  if (cached) {
    recordApiUsage("tollguru", "cache_hit");
    return { ok: true, tollCad: cached.tollCad, summary: cached.summary };
  }

  try {
    // Per TollGuru v2 Polyline API docs:
    // Submit exact route polyline, mapProvider: "google", departure_time, vehicle class/axles/dimensions
    const payload: Record<string, unknown> = {
      mapProvider: "google",
      polyline: params.encodedPolyline,
      departure_time: params.departureTimeIso,
      vehicle: {
        type: params.vehicleConfig.tollGuruVehicleType || "2AxlesAuto",
        axles: params.vehicleConfig.axleCount || 2,
        height: { value: params.vehicleConfig.heightMeters, unit: "meter" },
        length: { value: params.vehicleConfig.lengthMeters, unit: "meter" },
        weight: { value: params.vehicleConfig.grossWeightKg, unit: "kg" },
      },
      fuelOptions: { fuelCost: { value: 0, currency: "CAD" } },
    };

    const response = await fetchWithTimeoutAndRetry(
      "https://apis.tollguru.com/toll/v2/complete-polyline-from-mapping-service",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify(payload),
      },
      { timeoutMs: 8500, retries: 1 }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      recordApiUsage("tollguru", "error");
      await logTollProviderError({
        provider: "tollguru",
        statusCode: response.status,
        message: `TollGuru API HTTP ${response.status}: ${errText.slice(0, 240)}`,
        origin: params.origin,
        destination: params.destination,
      });
      return { ok: false, error: `HTTP ${response.status}` };
    }

    const data = (await response.json()) as {
      status?: string;
      route?: {
        hasTolls?: boolean;
        costs?: {
          tag?: number | null;
          cash?: number | null;
          licensePlate?: number | null;
          prepaidCard?: number | null;
          maximumTollCost?: number | null;
          minimumTollCost?: number | null;
        };
        tolls?: Array<{
          road?: string;
          name?: string;
          tagCost?: number;
          licensePlateCost?: number;
          currency?: string;
        }>;
      };
      summary?: {
        currency?: string;
      };
    };

    const currency = (data.summary?.currency || "CAD").toUpperCase();
    if (currency !== "CAD") {
      return { ok: false, error: `Unexpected TollGuru currency ${currency}` };
    }

    const costs = data.route?.costs;
    if (!costs) {
      return { ok: false, error: "TollGuru response missing route.costs" };
    }

    // Choose transponder (tag) vs camera/licensePlate price strictly matching fleet transponder config
    const selectedCost = params.vehicleConfig.transponderInstalled
      ? typeof costs.tag === "number" && costs.tag > 0
        ? costs.tag
        : null
      : typeof costs.licensePlate === "number" && costs.licensePlate > 0
        ? costs.licensePlate
        : typeof costs.cash === "number" && costs.cash > 0
          ? costs.cash
          : null;

    if (selectedCost === null || !Number.isFinite(selectedCost) || selectedCost <= 0) {
      return { ok: false, error: "TollGuru did not return a validated positive 407 ETR toll for this polyline" };
    }

    const tollCad = roundCurrency(selectedCost);
    const summary = `TollGuru verified exact-polyline toll (${params.vehicleConfig.transponderInstalled ? "407 ETR Transponder" : "Video / Camera"} rate, ${params.vehicleConfig.tollGuruVehicleType})`;

    recordApiUsage("tollguru", "ok");
    setCachedValue(cacheKey, { tollCad, summary }, 5 * 60_000);
    return { ok: true, tollCad, summary };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown TollGuru error";
    recordApiUsage("tollguru", "error");
    await logTollProviderError({
      provider: "tollguru",
      message: msg,
      origin: params.origin,
      destination: params.destination,
    });
    return { ok: false, error: msg };
  }
}

/**
 * Tier 2: Validate Google Routes travelAdvisory.tollInfo.
 * Accepted ONLY if:
 *  - Official polyline analysis confirms the route is on tolled Highway 407 ETR
 *  - Vehicle is a standard 2-axle Light Vehicle with transponder (Google Routes models 2-axle passenger vehicles)
 *  - Currency is CAD and estimatedPrice > 0
 *  - Sanity-checked within reasonable bounds of official 407 ETR distance (guards against missing camera fees or stale Google data)
 */
function extractValidatedGoogleToll(params: {
  googleTollInfo?: GoogleTollInfoRaw | null;
  vehicleConfig: VehicleTollClassificationConfig;
  officialAnalysis: Official407CalculationResult;
}): { ok: boolean; tollCad?: number; reason?: string } {
  if (!params.googleTollInfo?.estimatedPrice?.length) {
    return { ok: false, reason: "Google Routes returned no travelAdvisory.tollInfo" };
  }
  if (!params.officialAnalysis.uses407Etr) {
    return { ok: false, reason: "Route does not use verified 407 ETR corridor" };
  }
  if (params.vehicleConfig.official407Class !== "light") {
    return { ok: false, reason: "Google Routes tolls are not validated for heavy/unknown vehicle classes" };
  }
  // Google Routes toll estimates on 407 ETR assume standard transponder pass and do NOT include non-transponder camera fees ($5.30/$5.40)
  if (!params.vehicleConfig.transponderInstalled) {
    return {
      ok: false,
      reason: "Vehicle has no transponder — Google Routes estimate excludes 407 ETR camera fee; deferring to Official 407 ETR Rate Engine",
    };
  }

  const cadPrice = params.googleTollInfo.estimatedPrice.find(
    (p) => (p.currencyCode || "").toUpperCase() === "CAD"
  );
  if (!cadPrice) {
    return { ok: false, reason: "Google Routes tollInfo missing CAD currency" };
  }

  const units = Number(cadPrice.units || 0);
  const nanos = Number(cadPrice.nanos || 0) / 1e9;
  const total = roundCurrency(units + nanos);

  if (!Number.isFinite(total) || total <= 0) {
    return { ok: false, reason: "Google Routes tollInfo returned zero or invalid amount" };
  }

  // If official 407 calculation succeeded, verify Google's toll isn't wildly off (e.g. >45% drift due to outdated rates)
  if (
    params.officialAnalysis.status === "verified" &&
    typeof params.officialAnalysis.totalTollCad === "number" &&
    params.officialAnalysis.totalTollCad > 0
  ) {
    const ratio = total / params.officialAnalysis.totalTollCad;
    if (ratio < 0.65 || ratio > 1.45) {
      return {
        ok: false,
        reason: `Google Routes estimate ($${total.toFixed(2)}) drifted significantly from official 407 ETR table ($${params.officialAnalysis.totalTollCad.toFixed(2)}); deferring to Official 407 ETR Rate Engine`,
      };
    }
  }

  return { ok: true, tollCad: total };
}

/**
 * Evaluate toll pricing for an exact route polyline using the configured modular provider hierarchy.
 */
export async function estimateHighway407Toll(params: {
  encodedPolyline: string;
  scheduledPickupDate: Date;
  totalRouteDurationSeconds: number;
  vehicleCategory: VehicleCategory;
  googleTollInfo?: GoogleTollInfoRaw | null;
  routeStepHints?: string[];
  origin?: string;
  destination?: string;
  settingsOverride?: TollRouteSettings;
}): Promise<TollEstimateResult> {
  const settings = params.settingsOverride || (await getTollRouteSettings());
  const vehicleConfig =
    settings.vehicleClassifications[params.vehicleCategory] ||
    settings.vehicleClassifications["Black SUV"];

  // Always run geometry & official 407 ETR analysis first so we know definitively:
  // 1) Does this route ACTUALLY use tolled Highway 407 ETR (west of Brock Rd)?
  // 2) Or is it toll-free Highway 407 East (Ontario Reg. 76/25)?
  // 3) Or does it not use 407 at all?
  const officialAnalysis = calculateOfficial407TollFromPolyline({
    encodedPolyline: params.encodedPolyline,
    scheduledPickupDate: params.scheduledPickupDate,
    totalRouteDurationSeconds: params.totalRouteDurationSeconds,
    vehicleClass: vehicleConfig.official407Class,
    hasTransponder: vehicleConfig.transponderInstalled,
    rateTables: settings.annualRateTables,
    routeStepHints: params.routeStepHints,
  });

  // If the route does NOT use tolled Highway 407 ETR (including toll-free Highway 407 East), return cleanly
  if (!officialAnalysis.uses407Etr) {
    return {
      status: "no_407_etr",
      uses407Etr: false,
      uses407EastTollFree: officialAnalysis.uses407EastTollFree,
      tollFree407EastKm: officialAnalysis.tollFree407EastKm,
      total407EtrKm: 0,
      estimatedTollCad: 0,
      provider: "official_407_table",
      providerLabel: "Official 407 ETR Corridor Check",
      rateVersion: null,
      rateSourceUrl: null,
      rateLastVerifiedDate: null,
      vehicleClass: vehicleConfig,
      hasTransponder: vehicleConfig.transponderInstalled,
      breakdownSummary: officialAnalysis.reason || "No tolled Highway 407 ETR segments detected.",
      officialAnalysis,
      providerAttempts: [],
    };
  }

  // If physical vehicle class is unknown, NEVER guess a toll — require manual admin verification
  if (vehicleConfig.official407Class === "unknown") {
    return {
      status: "pending_confirmation",
      uses407Etr: true,
      uses407EastTollFree: officialAnalysis.uses407EastTollFree,
      tollFree407EastKm: officialAnalysis.tollFree407EastKm,
      total407EtrKm: officialAnalysis.total407EtrKm,
      estimatedTollCad: null,
      provider: "manual_admin",
      providerLabel: "Manual Admin Verification",
      rateVersion: null,
      rateSourceUrl: null,
      rateLastVerifiedDate: null,
      vehicleClass: vehicleConfig,
      hasTransponder: vehicleConfig.transponderInstalled,
      breakdownSummary: "Vehicle toll classification is unknown; requires dispatch confirmation.",
      officialAnalysis,
      pendingMessage: "407 Express Route — Toll price pending confirmation.",
      providerAttempts: [{ provider: "manual_admin", outcome: "Vehicle toll class unknown" }],
    };
  }

  const attempts: Array<{ provider: TollProviderId; outcome: string }> = [];
  const order: TollProviderId[] =
    settings.providerPriority?.length > 0
      ? settings.providerPriority
      : ["tollguru", "google_routes", "official_407_table", "manual_admin"];

  for (const provider of order) {
    if (provider === "tollguru") {
      const tg = await queryTollGuruExactPolyline({
        encodedPolyline: params.encodedPolyline,
        departureTimeIso: params.scheduledPickupDate.toISOString(),
        vehicleConfig,
        origin: params.origin,
        destination: params.destination,
      });
      if (tg.ok && typeof tg.tollCad === "number") {
        attempts.push({ provider: "tollguru", outcome: `Verified $${tg.tollCad.toFixed(2)} CAD` });
        return {
          status: "verified",
          uses407Etr: true,
          uses407EastTollFree: officialAnalysis.uses407EastTollFree,
          tollFree407EastKm: officialAnalysis.tollFree407EastKm,
          total407EtrKm: officialAnalysis.total407EtrKm,
          estimatedTollCad: tg.tollCad,
          provider: "tollguru",
          providerLabel: "TollGuru API v2 (Exact Polyline)",
          rateVersion: officialAnalysis.rateTableVersion || "TollGuru-Live",
          rateSourceUrl: "https://tollguru.com/407-ETR-toll-calculator",
          rateLastVerifiedDate: officialAnalysis.rateLastVerifiedDate,
          vehicleClass: vehicleConfig,
          hasTransponder: vehicleConfig.transponderInstalled,
          breakdownSummary: tg.summary || "TollGuru verified Highway 407 ETR toll",
          officialAnalysis,
          providerAttempts: attempts,
        };
      }
      attempts.push({ provider: "tollguru", outcome: `Skipped/Failed: ${tg.error || "unavailable"}` });
      continue;
    }

    if (provider === "google_routes") {
      if (!settings.allowGoogleRoutesTollFallback) {
        attempts.push({ provider: "google_routes", outcome: "Disabled in admin settings" });
        continue;
      }
      const g = extractValidatedGoogleToll({
        googleTollInfo: params.googleTollInfo,
        vehicleConfig,
        officialAnalysis,
      });
      if (g.ok && typeof g.tollCad === "number") {
        attempts.push({ provider: "google_routes", outcome: `Verified $${g.tollCad.toFixed(2)} CAD` });
        return {
          status: "verified",
          uses407Etr: true,
          uses407EastTollFree: officialAnalysis.uses407EastTollFree,
          tollFree407EastKm: officialAnalysis.tollFree407EastKm,
          total407EtrKm: officialAnalysis.total407EtrKm,
          estimatedTollCad: g.tollCad,
          provider: "google_routes",
          providerLabel: "Google Routes Verified Toll",
          rateVersion: officialAnalysis.rateTableVersion || "Google-Routes-v2",
          rateSourceUrl: officialAnalysis.rateSourceUrl,
          rateLastVerifiedDate: officialAnalysis.rateLastVerifiedDate,
          vehicleClass: vehicleConfig,
          hasTransponder: vehicleConfig.transponderInstalled,
          breakdownSummary: `Verified Google Routes 407 ETR toll (${officialAnalysis.total407EtrKm} km on 407 ETR, Light Vehicle with transponder)`,
          officialAnalysis,
          providerAttempts: attempts,
        };
      }
      attempts.push({ provider: "google_routes", outcome: `Skipped: ${g.reason || "unverified"}` });
      continue;
    }

    if (provider === "official_407_table") {
      if (
        officialAnalysis.status === "verified" &&
        typeof officialAnalysis.totalTollCad === "number" &&
        officialAnalysis.totalTollCad > 0
      ) {
        const firstSeg = officialAnalysis.segments[0];
        const zoneList = firstSeg?.zones.map((z) => z.zoneName).join(", ") || "407 ETR";
        const dirLabel = firstSeg?.direction === "eastbound" ? "Eastbound" : "Westbound";
        const transLabel = vehicleConfig.transponderInstalled
          ? "Transponder ($1.00 trip charge, $0 camera fee)"
          : `No Transponder ($1.00 trip + $${(firstSeg?.cameraChargeCad || 0).toFixed(2)} camera fee)`;

        attempts.push({
          provider: "official_407_table",
          outcome: `Verified $${officialAnalysis.totalTollCad.toFixed(2)} CAD (${officialAnalysis.rateTableVersion})`,
        });

        return {
          status: "verified",
          uses407Etr: true,
          uses407EastTollFree: officialAnalysis.uses407EastTollFree,
          tollFree407EastKm: officialAnalysis.tollFree407EastKm,
          total407EtrKm: officialAnalysis.total407EtrKm,
          estimatedTollCad: officialAnalysis.totalTollCad,
          provider: "official_407_table",
          providerLabel: `Official 407 ETR Rate Engine (${officialAnalysis.rateTableVersion})`,
          rateVersion: officialAnalysis.rateTableVersion,
          rateSourceUrl: officialAnalysis.rateSourceUrl,
          rateLastVerifiedDate: officialAnalysis.rateLastVerifiedDate,
          vehicleClass: vehicleConfig,
          hasTransponder: vehicleConfig.transponderInstalled,
          breakdownSummary: `${officialAnalysis.total407EtrKm} km on Hwy 407 ETR ${dirLabel} (${zoneList}) • Entry ${firstSeg?.entryTimeTorontoLabel || ""} (${firstSeg?.timeBandLabel || ""}) • ${transLabel}`,
          officialAnalysis,
          providerAttempts: attempts,
        };
      }
      attempts.push({
        provider: "official_407_table",
        outcome: `Unavailable: ${officialAnalysis.reason || "rate table unavailable"}`,
      });
      continue;
    }

    if (provider === "manual_admin") {
      break;
    }
  }

  // Tier 4: Manual Admin Verification — NEVER treat unavailable toll as $0!
  attempts.push({ provider: "manual_admin", outcome: "Routed to manual admin verification" });
  await logTollProviderError({
    provider: "manual_admin",
    message: `No automated toll provider could verify 407 ETR toll (${officialAnalysis.reason || "all providers failed"}). Marked pending confirmation.`,
    origin: params.origin,
    destination: params.destination,
  });

  return {
    status: "pending_confirmation",
    uses407Etr: true,
    uses407EastTollFree: officialAnalysis.uses407EastTollFree,
    tollFree407EastKm: officialAnalysis.tollFree407EastKm,
    total407EtrKm: officialAnalysis.total407EtrKm,
    estimatedTollCad: null,
    provider: "manual_admin",
    providerLabel: "Manual Admin Verification Required",
    rateVersion: null,
    rateSourceUrl: null,
    rateLastVerifiedDate: null,
    vehicleClass: vehicleConfig,
    hasTransponder: vehicleConfig.transponderInstalled,
    breakdownSummary:
      officialAnalysis.reason ||
      "Automatic Highway 407 ETR toll calculation could not be verified for this date/route.",
    officialAnalysis,
    pendingMessage: "407 Express Route — Toll price pending confirmation.",
    providerAttempts: attempts,
  };
}
