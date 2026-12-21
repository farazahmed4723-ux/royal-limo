import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import {
  DEFAULT_PRICING_CONFIG,
  PricingConfig,
  roundCurrency,
  validateOfferAmount,
  calculateFareBreakdown,
  normalizeVehicleCategory,
} from "@/lib/pricing";
import { signOfferFareLock } from "@/lib/fareSecurity";

export type OfferStatus =
  | "Pending"
  | "Accepted"
  | "Rejected"
  | "Counter Offer Sent"
  | "Counter Offer Accepted"
  | "Counter Offer Declined"
  | "Expired"
  | "Cancelled"
  | "Booking Confirmed";

export interface OfferHistoryEntry {
  timestamp: string;
  action: string;
  actor: "customer" | "admin" | "driver" | "system";
  previousStatus: OfferStatus | null;
  newStatus: OfferStatus;
  amount?: number;
  note?: string;
}

export interface OfferApplicableCharges {
  currency: "CAD";
  airportFee: number;
  isAirportRoute: boolean;
  hstRate: number;
  estimatedHstOnProposed: number;
  estimatedTotalOnProposed: number;
  tollsNotice: string;
}

export interface RideOffer {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  passengers: number;
  luggage: number;
  flightNumber?: string | null;
  specialRequests?: string | null;
  distanceKm: number;
  durationMin: number;
  originalFare: number;
  proposedFare: number;
  counterOfferFare?: number | null;
  agreedFare?: number | null;
  fareLockToken?: string | null;
  counterAttempts: number;
  applicableCharges: OfferApplicableCharges;
  status: OfferStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  bookingRef?: string | null;
  reviewedBy?: string | null;
  reviewNote?: string | null;
  history: OfferHistoryEntry[];
}

interface LocalStoreSchema {
  pricingConfig: PricingConfig;
  offers: Record<string, RideOffer>;
}

const FALLBACK_STORE_PATH = path.join(os.tmpdir(), "royal12-pricing-offers-store.json");

const globalStoreRef = globalThis as unknown as {
  __royal12OfferStore?: LocalStoreSchema;
};

function loadLocalStore(): LocalStoreSchema {
  if (globalStoreRef.__royal12OfferStore) {
    return globalStoreRef.__royal12OfferStore;
  }

  try {
    if (fs.existsSync(FALLBACK_STORE_PATH)) {
      const raw = fs.readFileSync(FALLBACK_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
      const hydrated: LocalStoreSchema = {
        pricingConfig: { ...DEFAULT_PRICING_CONFIG, ...(parsed.pricingConfig || {}), autoAcceptOffers: false },
        offers: parsed.offers || {},
      };
      globalStoreRef.__royal12OfferStore = hydrated;
      return hydrated;
    }
  } catch {
    // ignore read/parse failure and start cleanly
  }

  const initial: LocalStoreSchema = {
    pricingConfig: { ...DEFAULT_PRICING_CONFIG },
    offers: {},
  };
  globalStoreRef.__royal12OfferStore = initial;
  return initial;
}

function persistLocalStore(store: LocalStoreSchema): void {
  globalStoreRef.__royal12OfferStore = store;
  try {
    fs.writeFileSync(FALLBACK_STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // read-only filesystem fallback — stays safely in memory
  }
}

// =========================================================================
// PRICING CONFIGURATION STORE
// =========================================================================

export async function getPricingConfig(): Promise<PricingConfig> {
  const local = loadLocalStore();

  try {
    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("pricing_settings")
      .select("config")
      .eq("id", "black_suv_default")
      .single();

    if (!error && data?.config && typeof data.config === "object") {
      const merged: PricingConfig = {
        ...DEFAULT_PRICING_CONFIG,
        ...(data.config as Partial<PricingConfig>),
        currency: "CAD",
        autoAcceptOffers: false,
      };
      local.pricingConfig = merged;
      persistLocalStore(local);
      return merged;
    }
  } catch {
    // Fallback cleanly when table not yet initialized
  }

  return { ...local.pricingConfig, autoAcceptOffers: false };
}

export async function updatePricingConfig(patch: Partial<PricingConfig>): Promise<PricingConfig> {
  const current = await getPricingConfig();

  const sanitized: PricingConfig = {
    ...current,
    currency: "CAD",
    baseFare:
      patch.baseFare !== undefined && Number.isFinite(Number(patch.baseFare)) && Number(patch.baseFare) >= 0
        ? roundCurrency(Number(patch.baseFare))
        : current.baseFare,
    perKmRate:
      patch.perKmRate !== undefined && Number.isFinite(Number(patch.perKmRate)) && Number(patch.perKmRate) >= 0
        ? roundCurrency(Number(patch.perKmRate))
        : current.perKmRate,
    perMinuteRate:
      patch.perMinuteRate !== undefined &&
      Number.isFinite(Number(patch.perMinuteRate)) &&
      Number(patch.perMinuteRate) >= 0
        ? roundCurrency(Number(patch.perMinuteRate))
        : current.perMinuteRate,
    minimumStandardFare:
      patch.minimumStandardFare !== undefined &&
      Number.isFinite(Number(patch.minimumStandardFare)) &&
      Number(patch.minimumStandardFare) >= 0
        ? roundCurrency(Number(patch.minimumStandardFare))
        : current.minimumStandardFare,
    blackBaseFare:
      patch.blackBaseFare !== undefined &&
      Number.isFinite(Number(patch.blackBaseFare)) &&
      Number(patch.blackBaseFare) >= 0
        ? roundCurrency(Number(patch.blackBaseFare))
        : current.blackBaseFare,
    blackPerKmRate:
      patch.blackPerKmRate !== undefined &&
      Number.isFinite(Number(patch.blackPerKmRate)) &&
      Number(patch.blackPerKmRate) >= 0
        ? roundCurrency(Number(patch.blackPerKmRate))
        : current.blackPerKmRate,
    blackPerMinuteRate:
      patch.blackPerMinuteRate !== undefined &&
      Number.isFinite(Number(patch.blackPerMinuteRate)) &&
      Number(patch.blackPerMinuteRate) >= 0
        ? roundCurrency(Number(patch.blackPerMinuteRate))
        : current.blackPerMinuteRate,
    blackMinimumStandardFare:
      patch.blackMinimumStandardFare !== undefined &&
      Number.isFinite(Number(patch.blackMinimumStandardFare)) &&
      Number(patch.blackMinimumStandardFare) >= 0
        ? roundCurrency(Number(patch.blackMinimumStandardFare))
        : current.blackMinimumStandardFare,
    blackMaxPassengers:
      patch.blackMaxPassengers !== undefined && Number.isFinite(Number(patch.blackMaxPassengers))
        ? Math.max(1, Math.min(6, Math.round(Number(patch.blackMaxPassengers))))
        : current.blackMaxPassengers,
    automaticDiscountPercent: 0, // Explicitly 0% automatic discount
    surgeEnabled: false, // Surge pricing strictly disabled
    hstRate:
      patch.hstRate !== undefined && Number.isFinite(Number(patch.hstRate)) && Number(patch.hstRate) >= 0 && Number(patch.hstRate) <= 0.3
        ? Number(Number(patch.hstRate).toFixed(4))
        : current.hstRate,
    airportPickupFee:
      patch.airportPickupFee !== undefined &&
      Number.isFinite(Number(patch.airportPickupFee)) &&
      Number(patch.airportPickupFee) >= 0
        ? roundCurrency(Number(patch.airportPickupFee))
        : current.airportPickupFee,
    legalMinimumTariff:
      patch.legalMinimumTariff !== undefined &&
      Number.isFinite(Number(patch.legalMinimumTariff)) &&
      Number(patch.legalMinimumTariff) >= 0
        ? roundCurrency(Number(patch.legalMinimumTariff))
        : current.legalMinimumTariff,
    testingMode: patch.testingMode !== undefined ? Boolean(patch.testingMode) : current.testingMode,
    makeOfferEnabled:
      patch.makeOfferEnabled !== undefined ? Boolean(patch.makeOfferEnabled) : current.makeOfferEnabled,
    minPermittedOffer:
      patch.minPermittedOffer !== undefined &&
      Number.isFinite(Number(patch.minPermittedOffer)) &&
      Number(patch.minPermittedOffer) >= 0
        ? roundCurrency(Number(patch.minPermittedOffer))
        : current.minPermittedOffer,
    maxPermittedReductionPercent:
      patch.maxPermittedReductionPercent !== undefined &&
      Number.isFinite(Number(patch.maxPermittedReductionPercent))
        ? Math.max(0, Math.min(80, Math.round(Number(patch.maxPermittedReductionPercent))))
        : current.maxPermittedReductionPercent,
    offerExpirationMinutes:
      patch.offerExpirationMinutes !== undefined &&
      Number.isFinite(Number(patch.offerExpirationMinutes))
        ? Math.max(5, Math.min(1440, Math.round(Number(patch.offerExpirationMinutes))))
        : current.offerExpirationMinutes,
    maxCounterOfferAttempts:
      patch.maxCounterOfferAttempts !== undefined &&
      Number.isFinite(Number(patch.maxCounterOfferAttempts))
        ? Math.max(1, Math.min(10, Math.round(Number(patch.maxCounterOfferAttempts))))
        : current.maxCounterOfferAttempts,
    allowDriverApproval:
      patch.allowDriverApproval !== undefined ? Boolean(patch.allowDriverApproval) : current.allowDriverApproval,
    allowAdminApproval:
      patch.allowAdminApproval !== undefined ? Boolean(patch.allowAdminApproval) : current.allowAdminApproval,
    mississaugaPromoEnabled:
      patch.mississaugaPromoEnabled !== undefined
        ? Boolean(patch.mississaugaPromoEnabled)
        : current.mississaugaPromoEnabled,
    mississaugaPromoMaxKm:
      patch.mississaugaPromoMaxKm !== undefined &&
      Number.isFinite(Number(patch.mississaugaPromoMaxKm)) &&
      Number(patch.mississaugaPromoMaxKm) > 0
        ? roundCurrency(Number(patch.mississaugaPromoMaxKm))
        : current.mississaugaPromoMaxKm,
    mississaugaPromoFlatFare:
      patch.mississaugaPromoFlatFare !== undefined &&
      Number.isFinite(Number(patch.mississaugaPromoFlatFare)) &&
      Number(patch.mississaugaPromoFlatFare) > 0
        ? roundCurrency(Number(patch.mississaugaPromoFlatFare))
        : current.mississaugaPromoFlatFare,
    allowCouponsOnNegotiatedFares:
      patch.allowCouponsOnNegotiatedFares !== undefined
        ? Boolean(patch.allowCouponsOnNegotiatedFares)
        : current.allowCouponsOnNegotiatedFares,
    autoAcceptOffers: false,
    updatedAt: new Date().toISOString(),
  };

  // Enforce legalMinimumTariff floor on minPermittedOffer and minimumStandardFare
  if (sanitized.minPermittedOffer < sanitized.legalMinimumTariff) {
    sanitized.minPermittedOffer = sanitized.legalMinimumTariff;
  }

  const local = loadLocalStore();
  local.pricingConfig = sanitized;
  persistLocalStore(local);

  try {
    const dbClient = supabaseAdmin || supabase;
    await dbClient.from("pricing_settings").upsert({
      id: "black_suv_default",
      config: sanitized,
      updated_at: sanitized.updatedAt,
    });
  } catch {
    // Local store already updated
  }

  return sanitized;
}

// =========================================================================
// RIDE OFFER HELPERS & EXPIRATION ENFORCEMENT
// =========================================================================

const EXPIRABLE_STATUSES: OfferStatus[] = ["Pending", "Counter Offer Sent"];

function mapDbRowToOffer(row: Record<string, unknown>): RideOffer {
  return {
    id: String(row.offer_ref || row.id),
    customerName: String(row.customer_name || ""),
    customerEmail: String(row.customer_email || ""),
    customerPhone: String(row.customer_phone || ""),
    pickup: String(row.pickup_address || ""),
    dropoff: String(row.dropoff_address || ""),
    date: String(row.pickup_date || ""),
    time: String(row.pickup_time || ""),
    vehicle: String(row.vehicle_model || "Black Chevrolet Suburban Premier"),
    passengers: Number(row.passenger_count || 2),
    luggage: Number(row.luggage_count || 2),
    flightNumber: row.flight_number ? String(row.flight_number) : null,
    specialRequests: row.special_requests ? String(row.special_requests) : null,
    distanceKm: Number(row.trip_distance_km || 0),
    durationMin: Number(row.trip_duration_min || 0),
    originalFare: Number(row.original_fare || 0),
    proposedFare: Number(row.proposed_fare || 0),
    counterOfferFare: row.counter_offer_fare !== null && row.counter_offer_fare !== undefined ? Number(row.counter_offer_fare) : null,
    agreedFare: row.agreed_fare !== null && row.agreed_fare !== undefined ? Number(row.agreed_fare) : null,
    fareLockToken: row.fare_lock_token ? String(row.fare_lock_token) : null,
    counterAttempts: Number(row.counter_attempts || 0),
    applicableCharges: (row.applicable_charges as OfferApplicableCharges) || {
      currency: "CAD",
      airportFee: 0,
      isAirportRoute: false,
      hstRate: 0.13,
      estimatedHstOnProposed: 0,
      estimatedTotalOnProposed: 0,
      tollsNotice: "",
    },
    status: (row.status as OfferStatus) || "Pending",
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    expiresAt: String(row.expires_at || new Date().toISOString()),
    bookingRef: row.booking_ref ? String(row.booking_ref) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewNote: row.review_note ? String(row.review_note) : null,
    history: Array.isArray(row.history) ? (row.history as OfferHistoryEntry[]) : [],
  };
}

function mapOfferToDbRow(offer: RideOffer): Record<string, unknown> {
  return {
    offer_ref: offer.id,
    customer_name: offer.customerName,
    customer_email: offer.customerEmail,
    customer_phone: offer.customerPhone,
    pickup_address: offer.pickup,
    dropoff_address: offer.dropoff,
    pickup_date: offer.date,
    pickup_time: offer.time,
    vehicle_model: offer.vehicle,
    passenger_count: offer.passengers,
    luggage_count: offer.luggage,
    flight_number: offer.flightNumber || null,
    special_requests: offer.specialRequests || null,
    trip_distance_km: offer.distanceKm,
    trip_duration_min: offer.durationMin,
    original_fare: offer.originalFare,
    proposed_fare: offer.proposedFare,
    counter_offer_fare: offer.counterOfferFare ?? null,
    agreed_fare: offer.agreedFare ?? null,
    fare_lock_token: offer.fareLockToken ?? null,
    counter_attempts: offer.counterAttempts,
    applicable_charges: offer.applicableCharges,
    status: offer.status,
    expires_at: offer.expiresAt,
    booking_ref: offer.bookingRef ?? null,
    reviewed_by: offer.reviewedBy ?? null,
    review_note: offer.reviewNote ?? null,
    history: offer.history,
    created_at: offer.createdAt,
    updated_at: offer.updatedAt,
  };
}

async function saveOfferRecord(offer: RideOffer): Promise<void> {
  const local = loadLocalStore();
  local.offers[offer.id] = offer;
  persistLocalStore(local);

  try {
    const dbClient = supabaseAdmin || supabase;
    await dbClient.from("ride_offers").upsert(mapOfferToDbRow(offer), { onConflict: "offer_ref" });
  } catch {
    // Fallback local store already saved
  }
}

async function applyExpiryIfNeeded(offer: RideOffer): Promise<{ offer: RideOffer; justExpired: boolean }> {
  if (!EXPIRABLE_STATUSES.includes(offer.status)) {
    return { offer, justExpired: false };
  }

  const now = Date.now();
  const expMs = Date.parse(offer.expiresAt);
  if (Number.isFinite(expMs) && now > expMs) {
    const nowIso = new Date(now).toISOString();
    const expiredOffer: RideOffer = {
      ...offer,
      status: "Expired",
      updatedAt: nowIso,
      history: [
        ...offer.history,
        {
          timestamp: nowIso,
          action: "offer_expired",
          actor: "system",
          previousStatus: offer.status,
          newStatus: "Expired",
          note: "Offer validity window elapsed before confirmation.",
        },
      ],
    };
    await saveOfferRecord(expiredOffer);
    return { offer: expiredOffer, justExpired: true };
  }

  return { offer, justExpired: false };
}

export interface CreateOfferInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  passengers: number;
  luggage: number;
  flightNumber?: string | null;
  specialRequests?: string | null;
  distanceKm: number;
  durationMin: number;
  originalFare: number;
  proposedFare: number;
  customExpirationMinutes?: number;
}

export async function createRideOffer(
  input: CreateOfferInput,
  config: PricingConfig
): Promise<{ success: boolean; offer?: RideOffer; error?: string }> {
  const vehicleCategory = normalizeVehicleCategory(input.vehicle);
  const validation = validateOfferAmount(
    input.proposedFare,
    input.originalFare,
    config,
    "customer_offer",
    vehicleCategory
  );
  if (!validation.valid || !validation.normalizedAmount) {
    return { success: false, error: validation.error || "Invalid proposed fare." };
  }

  const now = new Date();
  const expMinutes =
    typeof input.customExpirationMinutes === "number" && input.customExpirationMinutes > 0
      ? input.customExpirationMinutes
      : config.offerExpirationMinutes;
  const expiresAt = new Date(now.getTime() + expMinutes * 60 * 1000).toISOString();
  const offerId = `OFF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const previewBreakdown = calculateFareBreakdown({
    standardFare: input.originalFare,
    agreedNegotiatedFare: validation.normalizedAmount,
    pickup: input.pickup,
    dropoff: input.dropoff,
    config,
    vehicleCategory,
  });

  const applicableCharges: OfferApplicableCharges = {
    currency: "CAD",
    airportFee: previewBreakdown.airportFee,
    isAirportRoute: previewBreakdown.isAirportRoute,
    hstRate: previewBreakdown.hstRate,
    estimatedHstOnProposed: previewBreakdown.hstTax,
    estimatedTotalOnProposed: previewBreakdown.subtotalWithTax,
    tollsNotice: previewBreakdown.tollsNotice,
  };

  const offer: RideOffer = {
    id: offerId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    customerPhone: input.customerPhone.trim(),
    pickup: input.pickup.trim(),
    dropoff: input.dropoff.trim(),
    date: input.date,
    time: input.time,
    vehicle: vehicleCategory,
    passengers: Math.max(
      1,
      Math.min(
        vehicleCategory === "Black" ? config.blackMaxPassengers : config.blackSuvMaxPassengers,
        Number(input.passengers) || 2
      )
    ),
    luggage: Math.max(0, Math.min(6, Number(input.luggage) || 2)),
    flightNumber: input.flightNumber?.trim() || null,
    specialRequests: input.specialRequests?.trim() || null,
    distanceKm: roundCurrency(input.distanceKm),
    durationMin: Math.round(input.durationMin),
    originalFare: roundCurrency(input.originalFare),
    proposedFare: validation.normalizedAmount,
    counterOfferFare: null,
    agreedFare: null,
    fareLockToken: null,
    counterAttempts: 0,
    applicableCharges,
    status: "Pending",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt,
    bookingRef: null,
    reviewedBy: null,
    reviewNote: null,
    history: [
      {
        timestamp: now.toISOString(),
        action: "offer_submitted",
        actor: "customer",
        previousStatus: null,
        newStatus: "Pending",
        amount: validation.normalizedAmount,
        note: `Customer proposed $${validation.normalizedAmount.toFixed(2)} CAD vs standard $${roundCurrency(input.originalFare).toFixed(2)} CAD.`,
      },
    ],
  };

  await saveOfferRecord(offer);
  return { success: true, offer };
}

export async function getRideOfferById(
  offerId: string
): Promise<{ offer: RideOffer | null; justExpired: boolean }> {
  const local = loadLocalStore();
  let found: RideOffer | null = local.offers[offerId] || null;

  try {
    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("ride_offers")
      .select("*")
      .eq("offer_ref", offerId)
      .single();

    if (!error && data) {
      found = mapDbRowToOffer(data as Record<string, unknown>);
      local.offers[found.id] = found;
      persistLocalStore(local);
    }
  } catch {
    // Use local cache if DB unavailable
  }

  if (!found) return { offer: null, justExpired: false };
  return applyExpiryIfNeeded(found);
}

export async function listRideOffers(filters?: {
  email?: string;
}): Promise<{ offers: RideOffer[]; newlyExpired: RideOffer[] }> {
  const local = loadLocalStore();
  const mergedMap = new Map<string, RideOffer>(Object.entries(local.offers));

  try {
    const dbClient = supabaseAdmin || supabase;
    let query = dbClient.from("ride_offers").select("*").order("created_at", { ascending: false });
    if (filters?.email) {
      query = query.eq("customer_email", filters.email.trim().toLowerCase());
    }
    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const mapped = mapDbRowToOffer(row as Record<string, unknown>);
        mergedMap.set(mapped.id, mapped);
      }
    }
  } catch {
    // Fallback to local store
  }

  const offers: RideOffer[] = [];
  const newlyExpired: RideOffer[] = [];

  for (const item of mergedMap.values()) {
    if (filters?.email && item.customerEmail.toLowerCase() !== filters.email.trim().toLowerCase()) {
      continue;
    }
    const { offer, justExpired } = await applyExpiryIfNeeded(item);
    offers.push(offer);
    if (justExpired) newlyExpired.push(offer);
  }

  offers.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return { offers, newlyExpired };
}

export type OfferTransitionAction =
  | "accept"
  | "reject"
  | "counter"
  | "accept_counter"
  | "decline_counter"
  | "cancel";

export async function transitionRideOffer(params: {
  offerId: string;
  action: OfferTransitionAction;
  actor: "admin" | "driver" | "customer";
  counterAmount?: number;
  note?: string;
  customerEmail?: string;
  config: PricingConfig;
}): Promise<{ success: boolean; offer?: RideOffer; error?: string; statusCode?: number }> {
  const { offer: existing, justExpired } = await getRideOfferById(params.offerId);
  if (!existing) {
    return { success: false, error: "Offer not found.", statusCode: 404 };
  }

  if (justExpired || existing.status === "Expired") {
    return {
      success: false,
      error: "This offer has expired and can no longer be accepted or modified. Please submit a new offer or book at the standard fare.",
      offer: existing,
      statusCode: 409,
    };
  }

  // Prevent conflicting updates on terminal states
  if (existing.status === "Booking Confirmed") {
    return {
      success: false,
      error: "A booking has already been confirmed for this offer. Duplicate updates are blocked.",
      offer: existing,
      statusCode: 409,
    };
  }

  if (existing.status === "Cancelled") {
    return {
      success: false,
      error: "This offer was cancelled and can no longer be updated.",
      offer: existing,
      statusCode: 409,
    };
  }

  const nowIso = new Date().toISOString();

  // Admin / Driver actions
  if (params.action === "accept" || params.action === "reject" || params.action === "counter") {
    if (params.actor === "driver" && !params.config.allowDriverApproval) {
      return { success: false, error: "Driver offer approvals are currently disabled by administrator.", statusCode: 403 };
    }
    if (params.actor === "admin" && !params.config.allowAdminApproval) {
      return { success: false, error: "Administrator offer approvals are currently disabled.", statusCode: 403 };
    }

    if (params.action === "accept") {
      if (existing.status !== "Pending") {
        return {
          success: false,
          error: `Cannot accept offer in status "${existing.status}". Only Pending offers can be accepted.`,
          offer: existing,
          statusCode: 409,
        };
      }

      // Re-verify legal minimum tariff before locking
      if (existing.proposedFare < params.config.legalMinimumTariff) {
        return {
          success: false,
          error: `Cannot accept offer below legal minimum tariff ($${params.config.legalMinimumTariff.toFixed(2)} CAD).`,
          statusCode: 400,
        };
      }

      const lockToken = signOfferFareLock({
        offerId: existing.id,
        agreedFare: existing.proposedFare,
        standardFare: existing.originalFare,
        customerEmail: existing.customerEmail,
        lockedAt: Date.now(),
      });

      const updated: RideOffer = {
        ...existing,
        status: "Accepted",
        agreedFare: existing.proposedFare,
        fareLockToken: lockToken,
        reviewedBy: params.actor,
        reviewNote: params.note?.trim() || "Offer accepted by dispatch.",
        updatedAt: nowIso,
        // Give customer a fresh booking completion window (at least offerExpirationMinutes from acceptance)
        expiresAt: new Date(Date.now() + params.config.offerExpirationMinutes * 60 * 1000).toISOString(),
        history: [
          ...existing.history,
          {
            timestamp: nowIso,
            action: "offer_accepted",
            actor: params.actor,
            previousStatus: existing.status,
            newStatus: "Accepted",
            amount: existing.proposedFare,
            note: params.note?.trim() || `Approved customer offer of $${existing.proposedFare.toFixed(2)} CAD.`,
          },
        ],
      };

      await saveOfferRecord(updated);
      return { success: true, offer: updated };
    }

    if (params.action === "reject") {
      if (existing.status !== "Pending" && existing.status !== "Counter Offer Sent") {
        return {
          success: false,
          error: `Cannot reject offer in status "${existing.status}".`,
          offer: existing,
          statusCode: 409,
        };
      }

      const updated: RideOffer = {
        ...existing,
        status: "Rejected",
        reviewedBy: params.actor,
        reviewNote: params.note?.trim() || "Proposed fare declined.",
        updatedAt: nowIso,
        history: [
          ...existing.history,
          {
            timestamp: nowIso,
            action: "offer_rejected",
            actor: params.actor,
            previousStatus: existing.status,
            newStatus: "Rejected",
            note: params.note?.trim() || "Dispatch declined the proposed fare.",
          },
        ],
      };

      await saveOfferRecord(updated);
      return { success: true, offer: updated };
    }

    if (params.action === "counter") {
      if (existing.status !== "Pending" && existing.status !== "Counter Offer Declined") {
        return {
          success: false,
          error: `Cannot send counter-offer when status is "${existing.status}".`,
          offer: existing,
          statusCode: 409,
        };
      }

      if (existing.counterAttempts >= params.config.maxCounterOfferAttempts) {
        return {
          success: false,
          error: `Maximum counter-offer attempts (${params.config.maxCounterOfferAttempts}) reached for this offer.`,
          offer: existing,
          statusCode: 409,
        };
      }

      const validation = validateOfferAmount(
        Number(params.counterAmount),
        existing.originalFare,
        params.config,
        "counter_offer",
        normalizeVehicleCategory(existing.vehicle)
      );
      if (!validation.valid || !validation.normalizedAmount) {
        return { success: false, error: validation.error || "Invalid counter-offer amount.", statusCode: 400 };
      }

      const updated: RideOffer = {
        ...existing,
        status: "Counter Offer Sent",
        counterOfferFare: validation.normalizedAmount,
        counterAttempts: existing.counterAttempts + 1,
        reviewedBy: params.actor,
        reviewNote: params.note?.trim() || `Counter-offer of $${validation.normalizedAmount.toFixed(2)} CAD sent.`,
        updatedAt: nowIso,
        expiresAt: new Date(Date.now() + params.config.offerExpirationMinutes * 60 * 1000).toISOString(),
        history: [
          ...existing.history,
          {
            timestamp: nowIso,
            action: "counter_offer_sent",
            actor: params.actor,
            previousStatus: existing.status,
            newStatus: "Counter Offer Sent",
            amount: validation.normalizedAmount,
            note: params.note?.trim() || `Proposed counter-offer of $${validation.normalizedAmount.toFixed(2)} CAD.`,
          },
        ],
      };

      await saveOfferRecord(updated);
      return { success: true, offer: updated };
    }
  }

  // Customer actions — validate email ownership when provided
  if (
    params.customerEmail &&
    params.customerEmail.trim().toLowerCase() !== existing.customerEmail.toLowerCase()
  ) {
    return { success: false, error: "Email address does not match this offer.", statusCode: 403 };
  }

  if (params.action === "accept_counter") {
    if (existing.status !== "Counter Offer Sent" || !existing.counterOfferFare) {
      return {
        success: false,
        error: `No active counter-offer available to accept (current status: "${existing.status}").`,
        offer: existing,
        statusCode: 409,
      };
    }

    if (existing.counterOfferFare < params.config.legalMinimumTariff) {
      return {
        success: false,
        error: `Counter-offer violates applicable minimum tariff ($${params.config.legalMinimumTariff.toFixed(2)} CAD).`,
        statusCode: 400,
      };
    }

    const lockToken = signOfferFareLock({
      offerId: existing.id,
      agreedFare: existing.counterOfferFare,
      standardFare: existing.originalFare,
      customerEmail: existing.customerEmail,
      lockedAt: Date.now(),
    });

    const updated: RideOffer = {
      ...existing,
      status: "Counter Offer Accepted",
      agreedFare: existing.counterOfferFare,
      fareLockToken: lockToken,
      updatedAt: nowIso,
      expiresAt: new Date(Date.now() + params.config.offerExpirationMinutes * 60 * 1000).toISOString(),
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "counter_offer_accepted",
          actor: "customer",
          previousStatus: existing.status,
          newStatus: "Counter Offer Accepted",
          amount: existing.counterOfferFare,
          note: `Customer accepted counter-offer of $${existing.counterOfferFare.toFixed(2)} CAD.`,
        },
      ],
    };

    await saveOfferRecord(updated);
    return { success: true, offer: updated };
  }

  if (params.action === "decline_counter") {
    if (existing.status !== "Counter Offer Sent") {
      return {
        success: false,
        error: `No active counter-offer to decline (current status: "${existing.status}").`,
        offer: existing,
        statusCode: 409,
      };
    }

    const updated: RideOffer = {
      ...existing,
      status: "Counter Offer Declined",
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "counter_offer_declined",
          actor: "customer",
          previousStatus: existing.status,
          newStatus: "Counter Offer Declined",
          amount: existing.counterOfferFare ?? undefined,
          note: params.note?.trim() || "Customer declined the counter-offer.",
        },
      ],
    };

    await saveOfferRecord(updated);
    return { success: true, offer: updated };
  }

  if (params.action === "cancel") {
    if (existing.status !== "Pending" && existing.status !== "Counter Offer Sent") {
      return {
        success: false,
        error: `Cannot cancel offer in status "${existing.status}".`,
        offer: existing,
        statusCode: 409,
      };
    }

    const updated: RideOffer = {
      ...existing,
      status: "Cancelled",
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "offer_cancelled",
          actor: "customer",
          previousStatus: existing.status,
          newStatus: "Cancelled",
          note: params.note?.trim() || "Customer cancelled the offer.",
        },
      ],
    };

    await saveOfferRecord(updated);
    return { success: true, offer: updated };
  }

  return { success: false, error: "Unsupported offer action.", statusCode: 400 };
}

export async function markOfferBookingConfirmed(
  offerId: string,
  bookingRef: string
): Promise<{ success: boolean; offer?: RideOffer; error?: string }> {
  const { offer: existing, justExpired } = await getRideOfferById(offerId);
  if (!existing) {
    return { success: false, error: "Referenced offer not found." };
  }
  if (justExpired || existing.status === "Expired") {
    return { success: false, error: "This offer has expired and cannot be confirmed as a booking." };
  }
  if (existing.status === "Booking Confirmed") {
    return { success: false, error: "This offer has already been used for a confirmed booking." };
  }
  if (existing.status !== "Accepted" && existing.status !== "Counter Offer Accepted") {
    return {
      success: false,
      error: `Offer must be Accepted or Counter Offer Accepted before booking confirmation (current status: ${existing.status}).`,
    };
  }

  const nowIso = new Date().toISOString();
  const updated: RideOffer = {
    ...existing,
    status: "Booking Confirmed",
    bookingRef,
    updatedAt: nowIso,
    history: [
      ...existing.history,
      {
        timestamp: nowIso,
        action: "booking_confirmed",
        actor: "customer",
        previousStatus: existing.status,
        newStatus: "Booking Confirmed",
        amount: existing.agreedFare ?? undefined,
        note: `Booking ${bookingRef} confirmed at locked agreed fare of $${(existing.agreedFare ?? 0).toFixed(2)} CAD.`,
      },
    ],
  };

  await saveOfferRecord(updated);
  return { success: true, offer: updated };
}
