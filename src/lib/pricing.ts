export const CURRENCY = "CAD" as const;

export type VehicleCategory = "Black SUV" | "Black";

export function normalizeVehicleCategory(vehicle?: string | null): VehicleCategory {
  if (typeof vehicle === "string" && vehicle.trim().toLowerCase() === "black") {
    return "Black";
  }
  return "Black SUV";
}

export interface CategoryPricingRates {
  vehicleCategory: VehicleCategory;
  baseFare: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumStandardFare: number;
  legalMinimumTariff: number;
  minPermittedOffer: number;
  maxPassengers: number;
}

export interface PricingConfig {
  currency: "CAD";
  // Black SUV Pricing Configuration (existing, unchanged)
  baseFare: number; // $18.00 CAD
  perKmRate: number; // $3.00 CAD / km
  perMinuteRate: number; // $0.60 CAD / min
  minimumStandardFare: number; // $40.00 CAD
  blackSuvMaxPassengers: number; // 6
  // Black Pricing Configuration (separate category)
  blackBaseFare: number; // $12.00 CAD
  blackPerKmRate: number; // $2.30 CAD / km
  blackPerMinuteRate: number; // $0.50 CAD / min
  blackMinimumStandardFare: number; // $35.00 CAD
  blackMaxPassengers: number; // 4
  automaticDiscountPercent: number; // 0%
  surgeEnabled: boolean; // false
  hstRate: number; // 0.13 (13% Ontario HST)
  airportPickupFee: number; // Optional GTAA / Airport fee (disclosed if > 0)
  legalMinimumTariff: number; // Applicable municipal/airport legal minimum tariff floor
  testingMode: boolean; // Testing mode active until business owner approval
  // Negotiation / Make Your Own Offer Controls
  makeOfferEnabled: boolean;
  minPermittedOffer: number;
  maxPermittedReductionPercent: number;
  offerExpirationMinutes: number;
  maxCounterOfferAttempts: number;
  allowDriverApproval: boolean;
  allowAdminApproval: boolean;
  allowCouponsOnNegotiatedFares: boolean;
  autoAcceptOffers: false; // Strictly disabled — offers always require human approval
  // Temporary Launch Promo: Flat Fare within Mississauga Radius (toggleable ON/OFF in Admin)
  mississaugaPromoEnabled: boolean;
  mississaugaPromoMaxKm: number; // 18 km
  mississaugaPromoFlatFare: number; // $85.00 CAD
  updatedAt?: string;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  currency: "CAD",
  baseFare: 18.0,
  perKmRate: 3.0,
  perMinuteRate: 0.6,
  minimumStandardFare: 40.0,
  blackSuvMaxPassengers: 6,
  blackBaseFare: 12.0,
  blackPerKmRate: 2.3,
  blackPerMinuteRate: 0.5,
  blackMinimumStandardFare: 35.0,
  blackMaxPassengers: 4,
  automaticDiscountPercent: 0,
  surgeEnabled: false,
  hstRate: 0.13,
  airportPickupFee: 0.0,
  legalMinimumTariff: 40.0,
  testingMode: true,
  makeOfferEnabled: true,
  minPermittedOffer: 40.0,
  maxPermittedReductionPercent: 25,
  offerExpirationMinutes: 30,
  maxCounterOfferAttempts: 2,
  allowDriverApproval: true,
  allowAdminApproval: true,
  allowCouponsOnNegotiatedFares: false,
  autoAcceptOffers: false,
  mississaugaPromoEnabled: true,
  mississaugaPromoMaxKm: 18,
  mississaugaPromoFlatFare: 85.0,
};

export function getCategoryPricingRates(
  vehicleCategory: VehicleCategory = "Black SUV",
  config: PricingConfig = DEFAULT_PRICING_CONFIG
): CategoryPricingRates {
  if (vehicleCategory === "Black") {
    const blackMin = Number.isFinite(config.blackMinimumStandardFare)
      ? config.blackMinimumStandardFare
      : DEFAULT_PRICING_CONFIG.blackMinimumStandardFare;
    return {
      vehicleCategory: "Black",
      baseFare: Number.isFinite(config.blackBaseFare)
        ? config.blackBaseFare
        : DEFAULT_PRICING_CONFIG.blackBaseFare,
      perKmRate: Number.isFinite(config.blackPerKmRate)
        ? config.blackPerKmRate
        : DEFAULT_PRICING_CONFIG.blackPerKmRate,
      perMinuteRate: Number.isFinite(config.blackPerMinuteRate)
        ? config.blackPerMinuteRate
        : DEFAULT_PRICING_CONFIG.blackPerMinuteRate,
      minimumStandardFare: blackMin,
      legalMinimumTariff: Math.min(config.legalMinimumTariff, blackMin),
      minPermittedOffer: Math.min(config.minPermittedOffer, blackMin),
      maxPassengers: Number.isFinite(config.blackMaxPassengers)
        ? config.blackMaxPassengers
        : DEFAULT_PRICING_CONFIG.blackMaxPassengers,
    };
  }

  return {
    vehicleCategory: "Black SUV",
    baseFare: config.baseFare,
    perKmRate: config.perKmRate,
    perMinuteRate: config.perMinuteRate,
    minimumStandardFare: config.minimumStandardFare,
    legalMinimumTariff: config.legalMinimumTariff,
    minPermittedOffer: config.minPermittedOffer,
    maxPassengers: Number.isFinite(config.blackSuvMaxPassengers)
      ? config.blackSuvMaxPassengers
      : DEFAULT_PRICING_CONFIG.blackSuvMaxPassengers,
  };
}

export const VALID_COUPONS: Record<string, { discountPercent: number; label: string }> = {
  ROYAL12VIP: { discountPercent: 10, label: "ROYAL12VIP (10% Off)" },
  ROYAL10: { discountPercent: 10, label: "ROYAL10 (10% Off First Ride)" },
  FIRST10: { discountPercent: 10, label: "FIRST10 (10% Off First Ride)" },
};

export interface StandardFareCalculation {
  currency: "CAD";
  vehicleCategory: VehicleCategory;
  distanceKm: number;
  durationMin: number;
  baseComponent: number;
  distanceComponent: number;
  durationComponent: number;
  rawCalculatedFare: number;
  minimumApplied: boolean;
  mississaugaFlatPromoApplied?: boolean;
  standardFare: number;
}

export type RouteOptionType = "standard" | "express_407";

export interface FareBreakdown {
  currency: "CAD";
  routeType: RouteOptionType;
  standardFare: number;
  activeRideFare: number; // standardFare OR accepted/negotiated agreedFare (NEVER reduced by 407 time savings)
  isNegotiated: boolean;
  couponCode: string | null;
  couponAllowed: boolean;
  couponDiscountAmount: number;
  couponCappedByTariff: boolean;
  airportFee: number;
  isAirportRoute: boolean;
  expressTollAmount: number | null; // null when toll is pending confirmation (NEVER $0 when unknown)
  tollPendingConfirmation: boolean;
  expressFareBeforeTax: number | null; // standardFare + verifiedTollEstimate (exact pre-tax express total)
  tollsNotice: string;
  taxableSubtotal: number;
  hstRate: number;
  hstTax: number;
  subtotalWithTax: number;
  tipAmount: number;
  finalPayableTotal: number;
}

export function roundCurrency(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
}

export function detectAirportRoute(pickup: string, dropoff: string): boolean {
  const combined = `${pickup || ""} ${dropoff || ""}`.toLowerCase();
  return (
    combined.includes("pearson") ||
    combined.includes("yyz") ||
    combined.includes("billy bishop") ||
    combined.includes("ytz") ||
    combined.includes("airport") ||
    combined.includes("yhm")
  );
}

export function detectMississaugaRoute(pickup?: string | null, dropoff?: string | null): boolean {
  const combined = `${pickup || ""} ${dropoff || ""}`.toLowerCase();
  if (!combined.trim()) return false;
  if (
    combined.includes("mississauga") ||
    combined.includes("square one") ||
    combined.includes("port credit") ||
    combined.includes("erin mills") ||
    combined.includes("meadowvale") ||
    combined.includes("streetsville") ||
    combined.includes("clarkson") ||
    combined.includes("cooksville") ||
    combined.includes("malton") ||
    combined.includes("heartland")
  ) {
    return true;
  }
  // Mississauga Forward Sortation Areas (FSA): L4T, L4V, L4W, L4X, L4Y, L4Z, L5A..L5W
  return /\b(l4[tvwxyz]|l5[abceghjklmnprstvw])\b/i.test(combined);
}

/**
 * Independent Vehicle Pricing Engine:
 * - Black SUV: MAX(40, 18 + (DistanceKM * 3.00) + (DurationMinutes * 0.60))
 * - Black:     MAX(35, 12 + (DistanceKM * 2.30) + (DurationMinutes * 0.50))
 * - Temporary Toggleable Launch Promo: Mississauga rides within 18 km => flat $85 CAD (10% coupon still applies)
 * No automatic discounts (0%) and surge pricing disabled.
 */
export function calculateStandardFare(
  distanceKm: number,
  durationMin: number,
  config: PricingConfig = DEFAULT_PRICING_CONFIG,
  vehicleCategory: VehicleCategory = "Black SUV",
  routeContext?: { pickup?: string | null; dropoff?: string | null }
): StandardFareCalculation {
  const safeKm = Math.max(0, Number.isFinite(distanceKm) ? distanceKm : 0);
  const safeMin = Math.max(0, Number.isFinite(durationMin) ? durationMin : 0);
  const rates = getCategoryPricingRates(vehicleCategory, config);

  // Integer-cent arithmetic to eliminate IEEE-754 rounding drift
  const baseCents = Math.round(rates.baseFare * 100);
  const distanceCents = Math.round(safeKm * Math.round(rates.perKmRate * 100));
  const durationCents = Math.round(safeMin * Math.round(rates.perMinuteRate * 100));
  const rawCents = baseCents + distanceCents + durationCents;

  // Temporary Mississauga Radius Flat Fare Promo (cleanly toggleable via config.mississaugaPromoEnabled)
  const promoEnabled =
    config.mississaugaPromoEnabled !== undefined
      ? Boolean(config.mississaugaPromoEnabled)
      : DEFAULT_PRICING_CONFIG.mississaugaPromoEnabled;
  const promoMaxKm =
    Number.isFinite(config.mississaugaPromoMaxKm) && config.mississaugaPromoMaxKm > 0
      ? config.mississaugaPromoMaxKm
      : DEFAULT_PRICING_CONFIG.mississaugaPromoMaxKm;
  const promoFlatFare =
    Number.isFinite(config.mississaugaPromoFlatFare) && config.mississaugaPromoFlatFare > 0
      ? roundCurrency(config.mississaugaPromoFlatFare)
      : DEFAULT_PRICING_CONFIG.mississaugaPromoFlatFare;

  if (
    promoEnabled &&
    routeContext &&
    safeKm > 0 &&
    safeKm <= promoMaxKm &&
    detectMississaugaRoute(routeContext.pickup, routeContext.dropoff)
  ) {
    return {
      currency: "CAD",
      vehicleCategory: rates.vehicleCategory,
      distanceKm: roundCurrency(safeKm),
      durationMin: Math.round(safeMin),
      baseComponent: baseCents / 100,
      distanceComponent: distanceCents / 100,
      durationComponent: durationCents / 100,
      rawCalculatedFare: rawCents / 100,
      minimumApplied: false,
      mississaugaFlatPromoApplied: true,
      standardFare: promoFlatFare,
    };
  }

  const minFloor = Math.max(rates.minimumStandardFare, rates.legalMinimumTariff);
  const minCents = Math.round(minFloor * 100);
  const finalCents = Math.max(minCents, rawCents);

  return {
    currency: "CAD",
    vehicleCategory: rates.vehicleCategory,
    distanceKm: roundCurrency(safeKm),
    durationMin: Math.round(safeMin),
    baseComponent: baseCents / 100,
    distanceComponent: distanceCents / 100,
    durationComponent: durationCents / 100,
    rawCalculatedFare: rawCents / 100,
    minimumApplied: rawCents < minCents,
    mississaugaFlatPromoApplied: false,
    standardFare: finalCents / 100,
  };
}

/**
 * Compute authoritative minimum permitted customer offer for a given standard fare,
 * strictly enforcing configurable minPermittedOffer, maxPermittedReductionPercent,
 * AND applicable legalMinimumTariff for the selected vehicle category.
 */
export function getNegotiationBounds(
  standardFare: number,
  config: PricingConfig = DEFAULT_PRICING_CONFIG,
  vehicleCategory: VehicleCategory = "Black SUV"
): {
  minAllowedOffer: number;
  maxAllowedOffer: number;
  maxReductionAmount: number;
  legalFloor: number;
} {
  const rates = getCategoryPricingRates(vehicleCategory, config);
  const legalFloor = Math.max(0, roundCurrency(rates.legalMinimumTariff));
  const reductionFactor = Math.max(0, Math.min(100, config.maxPermittedReductionPercent)) / 100;
  const maxReductionAmount = roundCurrency(standardFare * reductionFactor);
  const reducedFloor = roundCurrency(standardFare - maxReductionAmount);

  // Minimum offer must satisfy ALL three floors: legal tariff, category minimum offer, and max % reduction
  const minAllowedOffer = Math.min(
    roundCurrency(standardFare),
    roundCurrency(Math.max(legalFloor, rates.minPermittedOffer, reducedFloor))
  );

  // Customer offer cannot exceed standard fare (no reason to overpay; counter offers also bounded)
  const maxAllowedOffer = roundCurrency(standardFare);

  return {
    minAllowedOffer,
    maxAllowedOffer,
    maxReductionAmount,
    legalFloor,
  };
}

/**
 * Validate a proposed customer offer or driver/admin counter-offer against all rules & legal tariffs.
 */
export function validateOfferAmount(
  proposedFare: number,
  standardFare: number,
  config: PricingConfig = DEFAULT_PRICING_CONFIG,
  mode: "customer_offer" | "counter_offer" = "customer_offer",
  vehicleCategory: VehicleCategory = "Black SUV"
): { valid: boolean; error?: string; normalizedAmount?: number; bounds: ReturnType<typeof getNegotiationBounds> } {
  const rates = getCategoryPricingRates(vehicleCategory, config);
  const bounds = getNegotiationBounds(standardFare, config, vehicleCategory);

  if (!Number.isFinite(proposedFare) || proposedFare <= 0) {
    return { valid: false, error: "Please enter a valid fare amount in CAD.", bounds };
  }

  const normalized = roundCurrency(proposedFare);

  // Always enforce applicable legal minimum tariff
  if (normalized < bounds.legalFloor) {
    return {
      valid: false,
      error: `Proposed fare cannot be below the applicable minimum tariff of $${bounds.legalFloor.toFixed(2)} CAD.`,
      bounds,
    };
  }

  if (mode === "customer_offer") {
    if (!config.makeOfferEnabled) {
      return {
        valid: false,
        error: "Make Your Own Offer is currently disabled by dispatch. Please book at the standard fare.",
        bounds,
      };
    }

    if (normalized < bounds.minAllowedOffer) {
      return {
        valid: false,
        error: `Minimum permitted offer for this trip is $${bounds.minAllowedOffer.toFixed(2)} CAD (max ${config.maxPermittedReductionPercent}% reduction, minimum $${Math.max(rates.minPermittedOffer, bounds.legalFloor).toFixed(2)} CAD).`,
        bounds,
      };
    }

    if (normalized >= standardFare) {
      return {
        valid: false,
        error: `Your offer ($${normalized.toFixed(2)}) must be below the standard fare ($${standardFare.toFixed(2)} CAD). Otherwise, book directly at the standard fare.`,
        bounds,
      };
    }
  } else {
    // Counter-offer validation: must respect legal tariff floor and not exceed standard fare
    if (normalized > standardFare) {
      return {
        valid: false,
        error: `Counter-offer ($${normalized.toFixed(2)}) cannot exceed the standard calculated fare ($${standardFare.toFixed(2)} CAD).`,
        bounds,
      };
    }
  }

  return { valid: true, normalizedAmount: normalized, bounds };
}

/**
 * Compute full tax, coupon, applicable fee & optional gratuity breakdown.
 * Prevents double HST taxation and respects coupon stacking rules + category minimum tariff.
 */
export function calculateFareBreakdown(params: {
  standardFare: number;
  agreedNegotiatedFare?: number | null;
  couponCode?: string | null;
  tipOption?: "0" | "10" | "15" | "20" | "custom";
  customTipAmount?: number;
  pickup?: string;
  dropoff?: string;
  config?: PricingConfig;
  vehicleCategory?: VehicleCategory;
  routeType?: RouteOptionType;
  expressTollAmount?: number | null;
  tollPendingConfirmation?: boolean;
}): FareBreakdown {
  const config = params.config || DEFAULT_PRICING_CONFIG;
  const rates = getCategoryPricingRates(params.vehicleCategory || "Black SUV", config);
  const routeType: RouteOptionType = params.routeType === "express_407" ? "express_407" : "standard";
  const standardFare = roundCurrency(Math.max(rates.legalMinimumTariff, params.standardFare));
  const isNegotiated =
    typeof params.agreedNegotiatedFare === "number" &&
    Number.isFinite(params.agreedNegotiatedFare) &&
    params.agreedNegotiatedFare > 0;

  // CRITICAL BUSINESS RULE: Standard ride fare is NEVER reduced because 407 Express saves time.
  const activeRideFare = isNegotiated
    ? roundCurrency(Math.max(rates.legalMinimumTariff, params.agreedNegotiatedFare!))
    : standardFare;

  // Check coupon validity & stacking policy (no automatic discount!)
  // Coupons apply ONLY to activeRideFare — NEVER to pass-through Highway 407 ETR tolls.
  const normalizedCode = params.couponCode ? params.couponCode.trim().toUpperCase() : "";
  const matchedCoupon = normalizedCode ? VALID_COUPONS[normalizedCode] : undefined;
  const couponAllowed = Boolean(matchedCoupon) && (!isNegotiated || config.allowCouponsOnNegotiatedFares);

  let couponDiscountAmount = 0;
  let couponCappedByTariff = false;

  if (couponAllowed && matchedCoupon) {
    const rawDiscount = roundCurrency((activeRideFare * matchedCoupon.discountPercent) / 100);
    const maxLegalDiscount = Math.max(0, roundCurrency(activeRideFare - rates.legalMinimumTariff));
    if (rawDiscount > maxLegalDiscount) {
      couponDiscountAmount = maxLegalDiscount;
      couponCappedByTariff = true;
    } else {
      couponDiscountAmount = rawDiscount;
    }
  }

  const discountedRideFare = roundCurrency(activeRideFare - couponDiscountAmount);
  const isAirportRoute = detectAirportRoute(params.pickup || "", params.dropoff || "");
  const airportFee = isAirportRoute && config.airportPickupFee > 0 ? roundCurrency(config.airportPickupFee) : 0;

  // Express 407 ETR pass-through toll (Ontario road tolls are HST-exempt; never reduced by coupons)
  const tollPendingConfirmation =
    routeType === "express_407" &&
    (Boolean(params.tollPendingConfirmation) ||
      typeof params.expressTollAmount !== "number" ||
      !Number.isFinite(params.expressTollAmount) ||
      params.expressTollAmount <= 0);

  const expressTollAmount: number | null =
    routeType === "express_407"
      ? tollPendingConfirmation
        ? null
        : roundCurrency(params.expressTollAmount!)
      : 0;

  const expressFareBeforeTax: number | null =
    routeType === "express_407"
      ? expressTollAmount !== null
        ? roundCurrency(activeRideFare + expressTollAmount)
        : null
      : activeRideFare;

  // Ontario 13% HST calculated ONCE on taxable ride subtotal (existing tax rules preserved; road tolls HST-exempt)
  const taxableSubtotal = roundCurrency(discountedRideFare + airportFee);
  const hstTax = roundCurrency(taxableSubtotal * config.hstRate);
  const subtotalWithTax = roundCurrency(taxableSubtotal + hstTax);

  // Optional Gratuity (default $0.00; calculated cleanly on ride taxable subtotal or custom CAD)
  let tipAmount = 0;
  if (params.tipOption === "custom") {
    const parsed = Number(params.customTipAmount || 0);
    tipAmount = Number.isFinite(parsed) && parsed > 0 ? roundCurrency(parsed) : 0;
  } else if (params.tipOption && params.tipOption !== "0") {
    const pct = parseInt(params.tipOption, 10);
    tipAmount = Number.isFinite(pct) && pct > 0 ? roundCurrency((taxableSubtotal * pct) / 100) : 0;
  }

  const passThroughToll = routeType === "express_407" && expressTollAmount !== null ? expressTollAmount : 0;
  const finalPayableTotal = roundCurrency(subtotalWithTax + passThroughToll + tipAmount);

  const tollsNotice =
    routeType === "express_407"
      ? tollPendingConfirmation
        ? "407 Express Route — Toll price pending confirmation. Final quote will be confirmed prior to payment."
        : `Estimated Highway 407 ETR toll ($${passThroughToll.toFixed(2)} CAD pass-through, HST-exempt) included in route total.`
      : isAirportRoute
        ? "Standard route verified without Highway 407 ETR tolls. Optional 407 Express available where faster."
        : "Standard route selected. Optional Highway 407 ETR express toll routes are displayed separately when faster.";

  return {
    currency: "CAD",
    routeType,
    standardFare,
    activeRideFare,
    isNegotiated,
    couponCode: couponAllowed ? normalizedCode : null,
    couponAllowed,
    couponDiscountAmount,
    couponCappedByTariff,
    airportFee,
    isAirportRoute,
    expressTollAmount,
    tollPendingConfirmation,
    expressFareBeforeTax,
    tollsNotice,
    taxableSubtotal,
    hstRate: config.hstRate,
    hstTax,
    subtotalWithTax,
    tipAmount,
    finalPayableTotal,
  };
}

