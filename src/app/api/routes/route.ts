import { NextRequest, NextResponse } from "next/server";
import { getPricingConfig } from "@/lib/offerStore";
import {
  calculateStandardFare,
  calculateFareBreakdown,
  normalizeVehicleCategory,
  roundCurrency,
  VehicleCategory,
} from "@/lib/pricing";
import { signRouteQuote } from "@/lib/fareSecurity";
import {
  HWY_407_ETR_ZONES,
  calculateOfficial407TollFromPolyline,
  decodePolyline,
  getTorontoDateTimeParts,
  haversineKm,
  parseTorontoLocalDateTime,
} from "@/lib/toll407Rates";
import { estimateHighway407Toll, GoogleTollInfoRaw, TollEstimateResult } from "@/lib/tollService";
import { getTollRouteSettings } from "@/lib/tollSettingsStore";
import {
  checkRateLimit,
  fetchWithTimeoutAndRetry,
  getCachedValue,
  getClientIp,
  recordApiUsage,
  setCachedValue,
} from "@/lib/rateLimit";

interface GoogleRouteLegStep {
  navigationInstruction?: { instructions?: string };
  distanceMeters?: number;
  staticDuration?: string;
}

interface GoogleRouteLeg {
  distanceMeters?: number;
  duration?: string;
  staticDuration?: string;
  startLocation?: { latLng?: { latitude?: number; longitude?: number } };
  endLocation?: { latLng?: { latitude?: number; longitude?: number } };
  steps?: GoogleRouteLegStep[];
}

interface GoogleRouteRaw {
  distanceMeters?: number;
  duration?: string;
  staticDuration?: string;
  polyline?: { encodedPolyline?: string };
  travelAdvisory?: {
    tollInfo?: GoogleTollInfoRaw;
  };
  legs?: GoogleRouteLeg[];
  routeLabels?: string[];
  description?: string;
}

interface RouteWaypointInput {
  address?: string;
  placeId?: string;
  latLng?: { lat: number; lng: number };
}

function buildGoogleWaypoint(wp: RouteWaypointInput): Record<string, unknown> {
  if (wp.placeId && /^[A-Za-z0-9_\-]{6,256}$/.test(wp.placeId)) {
    return { placeId: wp.placeId };
  }
  if (
    wp.latLng &&
    typeof wp.latLng.lat === "number" &&
    typeof wp.latLng.lng === "number" &&
    Number.isFinite(wp.latLng.lat) &&
    Number.isFinite(wp.latLng.lng)
  ) {
    return {
      location: {
        latLng: {
          latitude: wp.latLng.lat,
          longitude: wp.latLng.lng,
        },
      },
    };
  }
  return { address: wp.address || "" };
}

function parseDurationSeconds(dur?: string): number {
  if (!dur) return 0;
  const n = parseInt(String(dur).replace("s", ""), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function extractStepHints(route: GoogleRouteRaw): string[] {
  const hints: string[] = [];
  if (route.description) hints.push(route.description);
  for (const leg of route.legs || []) {
    for (const step of leg.steps || []) {
      if (step.navigationInstruction?.instructions) {
        hints.push(step.navigationInstruction.instructions);
      }
    }
  }
  return hints;
}

/**
 * Compute a safe future departureTime ISO for Google Routes API TRAFFIC_AWARE_OPTIMAL.
 * Google requires departureTime to be in the future and within its traffic prediction horizon (~60-90 days).
 * For past/now times, uses now + 3 min. For far-future dates (e.g., 2027), maps to the matching weekday
 * & Toronto local time ~7 days ahead for accurate traffic modeling while keeping the EXACT scheduled
 * date for 407 ETR rate-table selection!
 */
function buildGoogleTrafficDepartureTimeIso(scheduledDate: Date): string {
  const nowMs = Date.now();
  const minFutureMs = nowMs + 3 * 60_000;
  const maxTrafficHorizonMs = nowMs + 60 * 86400_000;

  if (scheduledDate.getTime() < minFutureMs) {
    return new Date(minFutureMs).toISOString();
  }

  if (scheduledDate.getTime() <= maxTrafficHorizonMs) {
    return scheduledDate.toISOString();
  }

  // Map far-future trip (e.g. 2027) onto next matching day-of-week at the exact same Toronto wall time
  const targetParts = getTorontoDateTimeParts(scheduledDate);
  const nowParts = getTorontoDateTimeParts(new Date(nowMs + 86400_000));
  const daysToMatch = (targetParts.weekday - nowParts.weekday + 7) % 7;
  const proxyBase = new Date(nowMs + (daysToMatch + 7) * 86400_000);
  const proxyParts = getTorontoDateTimeParts(proxyBase);
  const hh = String(targetParts.hour).padStart(2, "0");
  const mm = String(targetParts.minute).padStart(2, "0");
  return parseTorontoLocalDateTime(proxyParts.dateStr, `${hh}:${mm}`).toISOString();
}

const ROUTES_FIELD_MASK = [
  "routes.distanceMeters",
  "routes.duration",
  "routes.staticDuration",
  "routes.polyline.encodedPolyline",
  "routes.travelAdvisory.tollInfo",
  "routes.legs.distanceMeters",
  "routes.legs.duration",
  "routes.legs.staticDuration",
  "routes.legs.startLocation",
  "routes.legs.endLocation",
  "routes.legs.steps.navigationInstruction",
  "routes.routeLabels",
  "routes.description",
].join(",");

async function callGoogleComputeRoutes(params: {
  apiKey: string;
  origin: RouteWaypointInput;
  destination: RouteWaypointInput;
  avoidTolls: boolean;
  departureTimeIso: string;
  computeAlternativeRoutes: boolean;
  viaLatLng?: { lat: number; lng: number };
}): Promise<{ ok: boolean; routes: GoogleRouteRaw[]; status: number; error?: string }> {
  const requestBody: Record<string, unknown> = {
    origin: buildGoogleWaypoint(params.origin),
    destination: buildGoogleWaypoint(params.destination),
    travelMode: "DRIVE",
    routingPreference: "TRAFFIC_AWARE_OPTIMAL",
    departureTime: params.departureTimeIso,
    extraComputations: ["TOLLS"],
    computeAlternativeRoutes: params.viaLatLng ? false : params.computeAlternativeRoutes,
    routeModifiers: {
      avoidTolls: params.avoidTolls,
      vehicleInfo: { emissionType: "GASOLINE" },
    },
    languageCode: "en-CA",
    units: "METRIC",
  };

  if (params.viaLatLng) {
    requestBody.intermediates = [
      {
        location: {
          latLng: {
            latitude: params.viaLatLng.lat,
            longitude: params.viaLatLng.lng,
          },
        },
        via: true,
      },
    ];
  }

  const response = await fetchWithTimeoutAndRetry(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": params.apiKey,
        "X-Goog-FieldMask": ROUTES_FIELD_MASK,
      },
      body: JSON.stringify(requestBody),
    },
    { timeoutMs: 10_000, retries: 1 }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    recordApiUsage("google_routes", "error");
    return {
      ok: false,
      routes: [],
      status: response.status,
      error: errText.slice(0, 400),
    };
  }

  const data = (await response.json()) as { routes?: GoogleRouteRaw[] };
  recordApiUsage("google_routes", "ok");
  return {
    ok: true,
    routes: Array.isArray(data.routes) ? data.routes : [],
    status: 200,
  };
}

/**
 * Pick a verified Highway 407 ETR corridor midpoint between origin & destination to probe
 * whether a genuine 407 ETR alternative exists when Google's default response didn't surface one.
 */
function findCandidate407ViaWaypoint(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number }
): { lat: number; lng: number } | null {
  const directKm = haversineKm(start, end);
  // Trips shorter than 12 km rarely benefit from detouring onto Highway 407 ETR
  if (directKm < 12) return null;

  // Must be within GTA / Golden Horseshoe 407 service envelope
  if (
    start.lat < 43.1 ||
    start.lat > 44.35 ||
    end.lat < 43.1 ||
    end.lat > 44.35 ||
    start.lng < -80.25 ||
    start.lng > -78.4 ||
    end.lng < -80.25 ||
    end.lng > -78.4
  ) {
    return null;
  }

  const mid = { lat: (start.lat + end.lat) / 2, lng: (start.lng + end.lng) / 2 };

  // Find the closest official 407 ETR vertex (strictly west of Brock Rd) to the trip midpoint
  let bestVertex: { lat: number; lng: number } | null = null;
  let bestDist = Infinity;

  for (const zone of HWY_407_ETR_ZONES) {
    for (const [lat, lng] of zone.vertices) {
      const d = haversineKm(mid, { lat, lng });
      if (d < bestDist) {
        bestDist = d;
        bestVertex = { lat, lng };
      }
    }
  }

  // Only probe 407 ETR if the highway passes within 22 km of the trip corridor midpoint
  // AND using it isn't a massive backwards detour
  if (!bestVertex || bestDist > 22) return null;
  const viaDetourKm = haversineKm(start, bestVertex) + haversineKm(bestVertex, end);
  if (viaDetourKm > directKm * 1.48) return null;

  return bestVertex;
}

function routeHasTollFreeVerification(route: GoogleRouteRaw, scheduledPickupDate: Date): {
  isTollFree: boolean;
  uses407Etr: boolean;
  uses407EastTollFree: boolean;
  tollFree407EastKm: number;
} {
  const poly = route.polyline?.encodedPolyline || "";
  const durSec = parseDurationSeconds(route.duration) || parseDurationSeconds(route.staticDuration) || 1800;
  const hints = extractStepHints(route);

  const check = calculateOfficial407TollFromPolyline({
    encodedPolyline: poly,
    scheduledPickupDate,
    totalRouteDurationSeconds: durSec,
    vehicleClass: "light",
    hasTransponder: true,
    routeStepHints: hints,
  });

  const googlePrice = route.travelAdvisory?.tollInfo?.estimatedPrice?.find(
    (p) => Number(p.units || 0) > 0 || Number(p.nanos || 0) > 0
  );

  // A route is verified toll-free ONLY if it does NOT traverse tolled 407 ETR AND Google does not report a toll price
  // (Highway 407 East east of Brock Rd is statutorily toll-free per Ontario Reg. 76/25!)
  const isTollFree = !check.uses407Etr && !googlePrice;
  return {
    isTollFree,
    uses407Etr: check.uses407Etr,
    uses407EastTollFree: check.uses407EastTollFree,
    tollFree407EastKm: check.tollFree407EastKm,
  };
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit("routes_compute", ip, 45, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many route calculations in a short period. Please wait a few seconds and retry.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = await req.json().catch(() => ({}));
    const origin = typeof body?.origin === "string" ? body.origin.trim() : "";
    const destination = typeof body?.destination === "string" ? body.destination.trim() : "";
    const originPlaceId = typeof body?.originPlaceId === "string" ? body.originPlaceId.trim() : undefined;
    const destinationPlaceId =
      typeof body?.destinationPlaceId === "string" ? body.destinationPlaceId.trim() : undefined;
    const originLatLng =
      body?.originLatLng &&
      typeof body.originLatLng.lat === "number" &&
      typeof body.originLatLng.lng === "number"
        ? { lat: body.originLatLng.lat, lng: body.originLatLng.lng }
        : undefined;
    const destinationLatLng =
      body?.destinationLatLng &&
      typeof body.destinationLatLng.lat === "number" &&
      typeof body.destinationLatLng.lng === "number"
        ? { lat: body.destinationLatLng.lat, lng: body.destinationLatLng.lng }
        : undefined;

    const pickupDate = typeof body?.pickupDate === "string" ? body.pickupDate.trim() : "";
    const pickupTime = typeof body?.pickupTime === "string" ? body.pickupTime.trim() : "";
    const vehicleCategory: VehicleCategory = normalizeVehicleCategory(body?.vehicle);

    if (!origin || !destination) {
      return NextResponse.json(
        { success: false, error: "Origin and Destination addresses are required." },
        { status: 400 }
      );
    }

    if (origin.length > 260 || destination.length > 260) {
      return NextResponse.json(
        { success: false, error: "Location input exceeds maximum length." },
        { status: 400 }
      );
    }

    const apiKey =
      process.env.GOOGLE_ROUTES_API_KEY ||
      process.env.GOOGLE_MAPS_SERVER_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Google Routes API key is not configured. Please contact dispatch for a quote.",
          requiresCustomQuote: true,
        },
        { status: 500 }
      );
    }

    const [config, tollSettings] = await Promise.all([
      getPricingConfig(),
      getTollRouteSettings(),
    ]);

    const scheduledPickupDate = parseTorontoLocalDateTime(pickupDate, pickupTime);
    const torontoParts = getTorontoDateTimeParts(scheduledPickupDate);
    const googleDepartureIso = buildGoogleTrafficDepartureTimeIso(scheduledPickupDate);

    // Permitted short-TTL route+toll cache (90 seconds) to prevent duplicate identical API billing
    const cacheKey = `dual_route:${originPlaceId || origin.toLowerCase()}|${destinationPlaceId || destination.toLowerCase()}|${torontoParts.dateStr}|${torontoParts.hour}:${Math.floor(torontoParts.minute / 15)}|${vehicleCategory}|${tollSettings.updatedAt}`;
    const cachedResponse = getCachedValue<Record<string, unknown>>(cacheKey);
    if (cachedResponse) {
      recordApiUsage("dual_route_engine", "cache_hit");
      return NextResponse.json({ ...cachedResponse, cached: true });
    }

    const originWp: RouteWaypointInput = {
      address: origin,
      placeId: originPlaceId,
      latLng: originLatLng,
    };
    const destWp: RouteWaypointInput = {
      address: destination,
      placeId: destinationPlaceId,
      latLng: destinationLatLng,
    };

    // Execute Request A (Standard avoidTolls: true) & Request B (Fastest avoidTolls: false) in parallel
    const [reqA, reqB] = await Promise.all([
      callGoogleComputeRoutes({
        apiKey,
        origin: originWp,
        destination: destWp,
        avoidTolls: true,
        departureTimeIso: googleDepartureIso,
        computeAlternativeRoutes: true,
      }),
      callGoogleComputeRoutes({
        apiKey,
        origin: originWp,
        destination: destWp,
        avoidTolls: false,
        departureTimeIso: googleDepartureIso,
        computeAlternativeRoutes: true,
      }),
    ]);

    if (!reqA.ok && !reqB.ok) {
      console.error("Google Routes API failed for both standard and express:", reqA.error || reqB.error);
      return NextResponse.json(
        {
          success: false,
          requiresCustomQuote: true,
          error:
            "Could not calculate live driving route between the specified locations. Please verify your addresses or contact dispatch.",
        },
        { status: 502 }
      );
    }

    const standardCandidates = reqA.routes.length > 0 ? reqA.routes : reqB.routes;
    if (standardCandidates.length === 0) {
      return NextResponse.json(
        {
          success: false,
          requiresCustomQuote: true,
          error: "No driving route found between these locations. Please contact dispatch for a custom quote.",
        },
        { status: 404 }
      );
    }

    // Evaluate Request A candidates — DO NOT assume avoidTolls guarantees toll-free!
    const analyzedStd = standardCandidates.map((r) => ({
      route: r,
      durSec: parseDurationSeconds(r.duration) || parseDurationSeconds(r.staticDuration) || 1800,
      check: routeHasTollFreeVerification(r, scheduledPickupDate),
    }));

    // Prefer fastest VERIFIED toll-free route; if Google returned no toll-free route, keep fastest and flag unverified
    const verifiedTollFreeList = analyzedStd
      .filter((x) => x.check.isTollFree)
      .sort((a, b) => a.durSec - b.durSec);
    const chosenStandardWrap =
      verifiedTollFreeList[0] || analyzedStd.sort((a, b) => a.durSec - b.durSec)[0];
    const standardRoute = chosenStandardWrap.route;

    const standardDistanceKm = Number(((standardRoute.distanceMeters || 0) / 1000).toFixed(1));
    const standardDurationSec = chosenStandardWrap.durSec;
    const standardDurationMin = Math.max(1, Math.round(standardDurationSec / 60));
    const standardStaticDurationMin = Math.max(
      1,
      Math.round((parseDurationSeconds(standardRoute.staticDuration) || standardDurationSec) / 60)
    );
    const standardPolyline = standardRoute.polyline?.encodedPolyline || "";

    // Evaluate Request B candidates for a genuine tolled Highway 407 ETR route
    const expressPool: GoogleRouteRaw[] = [...reqB.routes];

    const findBest407Candidate = (pool: GoogleRouteRaw[]) => {
      const matches = pool
        .map((r) => ({
          route: r,
          durSec: parseDurationSeconds(r.duration) || parseDurationSeconds(r.staticDuration) || 1800,
          check: routeHasTollFreeVerification(r, scheduledPickupDate),
        }))
        .filter((x) => x.check.uses407Etr)
        .sort((a, b) => a.durSec - b.durSec);
      return matches[0] || null;
    };

    let best407Candidate = tollSettings.express407Enabled
      ? findBest407Candidate(expressPool)
      : null;

    // If Request B did not naturally surface a 407 ETR route, probe via verified Highway 407 ETR midpoint waypoint
    if (tollSettings.express407Enabled && !best407Candidate) {
      const startLoc = standardRoute.legs?.[0]?.startLocation?.latLng;
      const endLoc =
        standardRoute.legs?.[standardRoute.legs.length - 1]?.endLocation?.latLng;
      const polyPts = decodePolyline(standardPolyline);
      const startCoord =
        startLoc?.latitude && startLoc?.longitude
          ? { lat: startLoc.latitude, lng: startLoc.longitude }
          : polyPts[0] || originLatLng;
      const endCoord =
        endLoc?.latitude && endLoc?.longitude
          ? { lat: endLoc.latitude, lng: endLoc.longitude }
          : polyPts[polyPts.length - 1] || destinationLatLng;

      if (startCoord && endCoord) {
        const via407 = findCandidate407ViaWaypoint(startCoord, endCoord);
        if (via407) {
          const probe = await callGoogleComputeRoutes({
            apiKey,
            origin: originWp,
            destination: destWp,
            avoidTolls: false,
            departureTimeIso: googleDepartureIso,
            computeAlternativeRoutes: false,
            viaLatLng: via407,
          });
          if (probe.ok && probe.routes.length > 0) {
            best407Candidate = findBest407Candidate(probe.routes);
          }
        }
      }
    }

    // Standard Ride Fares — strictly calculated using existing vehicle formulas on STANDARD route!
    // CRITICAL BUSINESS RULE: NEVER reduce standardFare because 407 Express is faster or shorter!
    const blackSuvStdCalc = calculateStandardFare(
      standardDistanceKm,
      standardDurationMin,
      config,
      "Black SUV",
      { pickup: origin, dropoff: destination }
    );
    const blackStdCalc = calculateStandardFare(
      standardDistanceKm,
      standardDurationMin,
      config,
      "Black",
      { pickup: origin, dropoff: destination }
    );
    const activeStdCalc = vehicleCategory === "Black" ? blackStdCalc : blackSuvStdCalc;

    // Determine whether to present Option B: 407 Express Route
    let expressOption: {
      available: boolean;
      distanceKm: number;
      durationMin: number;
      staticDurationMin: number;
      timeSavingsMin: number;
      polyline: string;
      description: string;
      routeLabels: string[];
      tollByCategory: Record<
        VehicleCategory,
        {
          status: TollEstimateResult["status"];
          estimatedTollCad: number | null;
          expressFareBeforeTax: number | null;
          provider: string;
          providerLabel: string;
          rateVersion: string | null;
          rateSourceUrl: string | null;
          rateLastVerifiedDate: string | null;
          total407EtrKm: number;
          hasTransponder: boolean;
          vehicleClassLabel: string;
          breakdownSummary: string;
          pendingMessage?: string;
          segments: NonNullable<TollEstimateResult["officialAnalysis"]>["segments"];
        }
      >;
    } | null = null;

    if (tollSettings.express407Enabled && best407Candidate) {
      const expRoute = best407Candidate.route;
      const expDistanceKm = Number(((expRoute.distanceMeters || 0) / 1000).toFixed(1));
      const expDurationSec = best407Candidate.durSec;
      const expDurationMin = Math.max(1, Math.round(expDurationSec / 60));
      const expStaticMin = Math.max(
        1,
        Math.round((parseDurationSeconds(expRoute.staticDuration) || expDurationSec) / 60)
      );
      const expPolyline = expRoute.polyline?.encodedPolyline || "";
      const timeSavingsMin = Math.max(0, standardDurationMin - expDurationMin);
      const isDuplicatePolyline = expPolyline !== "" && expPolyline === standardPolyline;

      // Only show 407 Express if NOT a duplicate AND delivers meaningful travel-time savings
      if (!isDuplicatePolyline && timeSavingsMin >= tollSettings.minTimeSavingsMinutes) {
        const expHints = extractStepHints(expRoute);
        const [suvToll, blackToll] = await Promise.all([
          estimateHighway407Toll({
            encodedPolyline: expPolyline,
            scheduledPickupDate,
            totalRouteDurationSeconds: expDurationSec,
            vehicleCategory: "Black SUV",
            googleTollInfo: expRoute.travelAdvisory?.tollInfo || null,
            routeStepHints: expHints,
            origin,
            destination,
            settingsOverride: tollSettings,
          }),
          estimateHighway407Toll({
            encodedPolyline: expPolyline,
            scheduledPickupDate,
            totalRouteDurationSeconds: expDurationSec,
            vehicleCategory: "Black",
            googleTollInfo: expRoute.travelAdvisory?.tollInfo || null,
            routeStepHints: expHints,
            origin,
            destination,
            settingsOverride: tollSettings,
          }),
        ]);

        if (suvToll.uses407Etr || blackToll.uses407Etr) {
          const mapCat = (
            toll: TollEstimateResult,
            stdFare: number
          ) => ({
            status: toll.status,
            estimatedTollCad: toll.estimatedTollCad,
            expressFareBeforeTax:
              toll.status === "verified" && typeof toll.estimatedTollCad === "number"
                ? roundCurrency(stdFare + toll.estimatedTollCad)
                : null,
            provider: toll.provider,
            providerLabel: toll.providerLabel,
            rateVersion: toll.rateVersion,
            rateSourceUrl: toll.rateSourceUrl,
            rateLastVerifiedDate: toll.rateLastVerifiedDate,
            total407EtrKm: toll.total407EtrKm,
            hasTransponder: toll.hasTransponder,
            vehicleClassLabel: `${toll.vehicleClass.makeModel} (${toll.vehicleClass.official407Class.toUpperCase()})`,
            breakdownSummary: toll.breakdownSummary,
            pendingMessage: toll.pendingMessage,
            segments: toll.officialAnalysis?.segments || [],
          });

          expressOption = {
            available: true,
            distanceKm: expDistanceKm,
            durationMin: expDurationMin,
            staticDurationMin: expStaticMin,
            timeSavingsMin,
            polyline: expPolyline,
            description: expRoute.description || "Highway 407 ETR Express Route",
            routeLabels: expRoute.routeLabels || [],
            tollByCategory: {
              "Black SUV": mapCat(suvToll, blackSuvStdCalc.standardFare),
              Black: mapCat(blackToll, blackStdCalc.standardFare),
            },
          };
        }
      }
    }

    const breakdown = calculateFareBreakdown({
      standardFare: activeStdCalc.standardFare,
      pickup: origin,
      dropoff: destination,
      config,
      vehicleCategory,
      routeType: "standard",
    });

    const quoteCreatedAt = new Date().toISOString();

    const routeQuoteToken = signRouteQuote({
      origin,
      destination,
      vehicleCategory,
      distanceKm: activeStdCalc.distanceKm,
      durationMin: activeStdCalc.durationMin,
      standardFare: activeStdCalc.standardFare,
      standardFareByCategory: {
        "Black SUV": blackSuvStdCalc.standardFare,
        Black: blackStdCalc.standardFare,
      },
      hasExpressOption: Boolean(expressOption?.available),
      expressDistanceKm: expressOption?.distanceKm ?? null,
      expressDurationMin: expressOption?.durationMin ?? null,
      timeSavingsMin: expressOption?.timeSavingsMin ?? 0,
      expressTollByCategory: expressOption
        ? {
            "Black SUV": {
              estimatedTollCad: expressOption.tollByCategory["Black SUV"].estimatedTollCad,
              status: expressOption.tollByCategory["Black SUV"].status,
              provider: expressOption.tollByCategory["Black SUV"].provider,
              rateVersion: expressOption.tollByCategory["Black SUV"].rateVersion,
            },
            Black: {
              estimatedTollCad: expressOption.tollByCategory.Black.estimatedTollCad,
              status: expressOption.tollByCategory.Black.status,
              provider: expressOption.tollByCategory.Black.provider,
              rateVersion: expressOption.tollByCategory.Black.rateVersion,
            },
          }
        : undefined,
      quoteCreatedAt,
      issuedAt: Date.now(),
    });

    const responsePayload = {
      success: true,
      origin,
      destination,
      vehicleCategory,
      businessTimezone: "America/Toronto",
      scheduledDepartureToronto: `${torontoParts.dateStr} ${String(torontoParts.hour).padStart(2, "0")}:${String(torontoParts.minute).padStart(2, "0")} ET`,
      quoteCreatedAt,
      // Backward-compatible top-level standard route fields
      distanceKm: activeStdCalc.distanceKm,
      durationMin: activeStdCalc.durationMin,
      polyline: standardPolyline,
      baseFare: activeStdCalc.standardFare,
      standardFare: activeStdCalc.standardFare,
      fareCalculation: activeStdCalc,
      faresByCategory: {
        "Black SUV": blackSuvStdCalc,
        Black: blackStdCalc,
      },
      airportFee: breakdown.airportFee,
      isAirportRoute: breakdown.isAirportRoute,
      hst: breakdown.hstTax,
      totalFare: breakdown.finalPayableTotal,
      routeQuoteToken,
      testingMode: config.testingMode,
      description: standardRoute.description || "Direct Standard Highway Route",
      // Smart Dual-Route Payload
      standardRoute: {
        distanceKm: standardDistanceKm,
        durationMin: standardDurationMin,
        staticDurationMin: standardStaticDurationMin,
        polyline: standardPolyline,
        description: standardRoute.description || "Standard Route",
        routeLabels: standardRoute.routeLabels || [],
        isVerifiedTollFree: chosenStandardWrap.check.isTollFree,
        uses407EastTollFree: chosenStandardWrap.check.uses407EastTollFree,
        tollFree407EastKm: chosenStandardWrap.check.tollFree407EastKm,
      },
      express407Route: expressOption,
      express407Enabled: tollSettings.express407Enabled,
    };

    setCachedValue(cacheKey, responsePayload, 90_000);
    return NextResponse.json(responsePayload);
  } catch (err: unknown) {
    console.error("Dual-route calculation error:", err);
    return NextResponse.json(
      {
        success: false,
        requiresCustomQuote: true,
        error: "Route calculation service is temporarily unavailable. Please retry or call dispatch.",
      },
      { status: 503 }
    );
  }
}
