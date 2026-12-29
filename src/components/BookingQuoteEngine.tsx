"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  MapPin,
  Clock,
  Car,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Copy,
  ShieldCheck,
  ArrowRight,
  Plane,
  UserCheck,
  Banknote,
  Tag,
  RefreshCw,
  Check,
  X,
  Info,
  Zap,
  Printer,
  Star,
} from "lucide-react";
import { BookingData } from "./BookingWidget";
import InteractiveRouteMap from "./InteractiveRouteMap";
import AddressAutocompleteInput, { SelectedPlacePayload } from "./AddressAutocompleteInput";
import ScrollReveal, { PopCard } from "./ScrollReveal";
import { useAuth } from "@/context/AuthContext";
import {
  DEFAULT_PRICING_CONFIG,
  PricingConfig,
  RouteOptionType,
  calculateFareBreakdown,
  calculateStandardFare,
  getCategoryPricingRates,
  getNegotiationBounds,
  normalizeVehicleCategory,
} from "@/lib/pricing";
import {
  validateCustomerEmail,
  validateCustomerName,
  validateMobileNumber,
} from "@/lib/formValidation";

interface ExpressCategoryTollQuote {
  status: "verified" | "no_407_etr" | "pending_confirmation";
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
}

interface DualRouteExpressOption {
  available: boolean;
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  timeSavingsMin: number;
  polyline: string;
  description: string;
  routeLabels: string[];
  tollByCategory: {
    "Black SUV": ExpressCategoryTollQuote;
    Black: ExpressCategoryTollQuote;
  };
}

interface DualRouteStandardOption {
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  polyline: string;
  description: string;
  isVerifiedTollFree: boolean;
  uses407EastTollFree: boolean;
  tollFree407EastKm: number;
}

interface ActiveRideOffer {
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
  distanceKm: number;
  durationMin: number;
  originalFare: number;
  proposedFare: number;
  counterOfferFare?: number | null;
  agreedFare?: number | null;
  fareLockToken?: string | null;
  counterAttempts: number;
  status:
    | "Pending"
    | "Accepted"
    | "Rejected"
    | "Counter Offer Sent"
    | "Counter Offer Accepted"
    | "Counter Offer Declined"
    | "Expired"
    | "Cancelled"
    | "Booking Confirmed";
  createdAt: string;
  expiresAt: string;
  reviewNote?: string | null;
  bookingRef?: string | null;
}

interface BookingQuoteEngineProps {
  initialData?: BookingData | null;
}

export default function BookingQuoteEngine({ initialData }: BookingQuoteEngineProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const { user, isVerified, openAuthModal, saveTripDraft, getTripDraft } = useAuth();

  // Form states (empty on initial load until customer enters pickup & drop-off)
  const [pickup, setPickup] = useState(initialData?.pickup || "");
  const [dropoff, setDropoff] = useState(initialData?.dropoff || "");
  const [date, setDate] = useState(initialData?.date || "");
  useEffect(() => {
    if (!date) {
      const t = setTimeout(() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        setDate(d.toISOString().split("T")[0]);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [date]);
  const [time, setTime] = useState(initialData?.time || "14:00");
  const [vehicle, setVehicle] = useState<"Black SUV" | "Black">(
    initialData?.vehicle === "Black" ? "Black" : "Black SUV"
  );
  const [passengers, setPassengers] = useState(initialData?.passengers || 2);
  const [luggage, setLuggage] = useState(initialData?.luggage || 2);
  const [flightNumber, setFlightNumber] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  // Customer Contact
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [step2Errors, setStep2Errors] = useState<{ name?: string; phone?: string; email?: string }>({});

  // Restore saved trip draft asynchronously on initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      const draft = getTripDraft();
      if (draft) {
        if (draft.pickup && !initialData?.pickup) setPickup(draft.pickup);
        if (draft.dropoff && !initialData?.dropoff) setDropoff(draft.dropoff);
        if (draft.date && !initialData?.date) setDate(draft.date);
        if (draft.time && !initialData?.time) setTime(draft.time);
        if (draft.passengers) setPassengers(draft.passengers);
        if (draft.luggage) setLuggage(draft.luggage);
        if (draft.flightNumber) setFlightNumber(draft.flightNumber);
        if (draft.specialRequests) setSpecialRequests(draft.specialRequests);
        if (draft.customerName) setCustomerName(draft.customerName);
        if (draft.customerEmail) setCustomerEmail(draft.customerEmail);
        if (draft.customerPhone) setCustomerPhone(draft.customerPhone);
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-populate customer fields when authenticated user profile is available
  useEffect(() => {
    if (user) {
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
      const t = setTimeout(() => {
        if (fullName && !customerName) setCustomerName(fullName);
        if (user.email && !customerEmail) setCustomerEmail(user.email);
        if (user.phone && !customerPhone) setCustomerPhone(user.phone);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [user, customerName, customerEmail, customerPhone]);

  // Live Google Dual-Route & Highway 407 ETR Express State
  const [pickupPlace, setPickupPlace] = useState<SelectedPlacePayload>({
    address: initialData?.pickup || "",
    placeId: initialData?.pickupPlaceId,
    lat: initialData?.pickupLatLng?.lat,
    lng: initialData?.pickupLatLng?.lng,
  });
  const [dropoffPlace, setDropoffPlace] = useState<SelectedPlacePayload>({
    address: initialData?.dropoff || "",
    placeId: initialData?.dropoffPlaceId,
    lat: initialData?.dropoffLatLng?.lat,
    lng: initialData?.dropoffLatLng?.lng,
  });
  const [committedOrigin, setCommittedOrigin] = useState(initialData?.pickup || "");
  const [committedDestination, setCommittedDestination] = useState(initialData?.dropoff || "");
  const [tripDistanceKm, setTripDistanceKm] = useState(0);
  const [tripDurationMin, setTripDurationMin] = useState(0);
  const [routePolyline, setRoutePolyline] = useState("");
  const [standardRouteOption, setStandardRouteOption] = useState<DualRouteStandardOption | null>(null);
  const [express407Option, setExpress407Option] = useState<DualRouteExpressOption | null>(null);
  const [selectedRouteType, setSelectedRouteType] = useState<RouteOptionType>("standard");
  const [show407InfoStrip, setShow407InfoStrip] = useState(true);
  const [routeQuoteToken, setRouteQuoteToken] = useState<string | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const lastFetchedRouteKeyRef = useRef<string>("");
  const routeAbortRef = useRef<AbortController | null>(null);

  // Central Backend Pricing Config & Offer Negotiation State
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [showMakeOffer, setShowMakeOffer] = useState(false);
  const [proposedFareInput, setProposedFareInput] = useState("");
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerNotice, setOfferNotice] = useState<string | null>(null);
  const [activeOffer, setActiveOffer] = useState<ActiveRideOffer | null>(null);
  const [offerActionLoading, setOfferActionLoading] = useState(false);

  // Pricing calculations (ROYAL10 pre-filled to match top banner & Google Ads)
  const [tipOption, setTipOption] = useState<"0" | "10" | "15" | "20" | "custom">("0");
  const [customTip, setCustomTip] = useState("");
  const [couponCode, setCouponCode] = useState("ROYAL10");
  const [couponApplied, setCouponApplied] = useState(true);
  const [couponMessage, setCouponMessage] = useState<string | null>(
    "10% first-ride discount applied automatically."
  );
  const [paymentMethod, setPaymentMethod] = useState<"interac" | "in-person">("interac");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [bookingRef, setBookingRef] = useState("R12-784920");
  const [confirmedServerTotal, setConfirmedServerTotal] = useState<number | null>(null);

  // Fetch central Black SUV pricing config from backend
  useEffect(() => {
    let active = true;
    fetch("/api/pricing")
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && data.config) {
          setPricingConfig(data.config);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load/refresh offer status by ID
  const refreshOfferStatus = useCallback(async (offerId: string, hydrateTrip = false) => {
    try {
      const res = await fetch(`/api/offers/${encodeURIComponent(offerId)}`);
      const data = await res.json();
      if (data?.success && data.offer) {
        const fetched = data.offer as ActiveRideOffer;
        setActiveOffer(fetched);
        if (hydrateTrip) {
          setPickup(fetched.pickup);
          setDropoff(fetched.dropoff);
          setDate(fetched.date);
          setTime(fetched.time);
          setPassengers(fetched.passengers);
          setLuggage(fetched.luggage);
          setTripDistanceKm(fetched.distanceKm);
          setTripDurationMin(fetched.durationMin);
          setCustomerName(fetched.customerName);
          setCustomerEmail(fetched.customerEmail);
          setCustomerPhone(fetched.customerPhone);
        }
        return fetched;
      }
    } catch {
      // ignore network error during polling
    }
    return null;
  }, []);

  // Hydrate offer from URL (?offerId=OFF-...) or sessionStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlOfferId = params.get("offerId");
    const savedOfferId = urlOfferId || sessionStorage.getItem("royal12_active_offer_id");
    if (savedOfferId) {
      const t = setTimeout(() => {
        refreshOfferStatus(savedOfferId, Boolean(urlOfferId));
      }, 0);
      return () => clearTimeout(t);
    }
  }, [refreshOfferStatus]);

  // Poll offer status every 12s while awaiting driver review or customer decision
  useEffect(() => {
    if (!activeOffer) return;
    if (activeOffer.status !== "Pending" && activeOffer.status !== "Counter Offer Sent") return;
    const interval = setInterval(() => {
      refreshOfferStatus(activeOffer.id, false);
    }, 12000);
    return () => clearInterval(interval);
  }, [activeOffer, refreshOfferStatus]);

  // Call server-side Smart Dual-Route Engine ONLY when valid locations or schedule are committed
  // (NEVER recalculates on every keystroke; prevents duplicate concurrent requests)
  const triggerDualRouteCalculation = useCallback(
    async (params: {
      originAddr: string;
      destAddr: string;
      originMeta?: SelectedPlacePayload;
      destMeta?: SelectedPlacePayload;
      tripDate: string;
      tripTime: string;
      vehicleCat: "Black SUV" | "Black";
      force?: boolean;
    }) => {
      const cleanOrigin = params.originAddr.trim();
      const cleanDest = params.destAddr.trim();
      if (cleanOrigin.length < 3 || cleanDest.length < 3) return;

      const reqKey = `${params.originMeta?.placeId || cleanOrigin.toLowerCase()}|${params.destMeta?.placeId || cleanDest.toLowerCase()}|${params.tripDate}|${params.tripTime}|${params.vehicleCat}`;
      if (!params.force && lastFetchedRouteKeyRef.current === reqKey) return;
      lastFetchedRouteKeyRef.current = reqKey;

      if (routeAbortRef.current) {
        routeAbortRef.current.abort();
      }
      const controller = new AbortController();
      routeAbortRef.current = controller;

      setIsCalculatingRoute(true);
      setRouteError(null);

      try {
        const res = await fetch("/api/routes/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: cleanOrigin,
            destination: cleanDest,
            originPlaceId: params.originMeta?.placeId,
            destinationPlaceId: params.destMeta?.placeId,
            originLatLng:
              typeof params.originMeta?.lat === "number" && typeof params.originMeta?.lng === "number"
                ? { lat: params.originMeta.lat, lng: params.originMeta.lng }
                : undefined,
            destinationLatLng:
              typeof params.destMeta?.lat === "number" && typeof params.destMeta?.lng === "number"
                ? { lat: params.destMeta.lat, lng: params.destMeta.lng }
                : undefined,
            pickupDate: params.tripDate,
            pickupTime: params.tripTime,
            vehicle: params.vehicleCat,
          }),
          signal: controller.signal,
        });

        const data = await res.json();
        if (controller.signal.aborted) return;

        if (data.success) {
          setTripDistanceKm(data.distanceKm);
          setTripDurationMin(data.durationMin);
          setRoutePolyline(data.polyline || "");
          setRouteQuoteToken(data.routeQuoteToken || null);
          setStandardRouteOption(data.standardRoute || null);

          if (data.express407Route?.available) {
            setExpress407Option(data.express407Route as DualRouteExpressOption);
          } else {
            setExpress407Option(null);
            // Always revert to default verified toll-free Standard Route when no useful 407 route exists
            setSelectedRouteType("standard");
          }
        } else {
          setRouteError(data.error || "Could not calculate direct driving route.");
          setExpress407Option(null);
          setSelectedRouteType("standard");
        }
      } catch (err: unknown) {
        if ((err as Error)?.name === "AbortError") return;
        setRouteError("Live route estimation temporarily unavailable. Please retry.");
        console.error("Route fetch error:", err);
      } finally {
        if (!controller.signal.aborted) {
          setIsCalculatingRoute(false);
        }
      }
    },
    []
  );

  // Trigger route calculation when committed locations or schedule date/time change
  useEffect(() => {
    if (!committedOrigin.trim() || !committedDestination.trim() || !date) return;
    const t = setTimeout(() => {
      void triggerDualRouteCalculation({
        originAddr: committedOrigin,
        destAddr: committedDestination,
        originMeta: pickupPlace,
        destMeta: dropoffPlace,
        tripDate: date,
        tripTime: time,
        vehicleCat: vehicle,
      });
    }, 120);
    return () => clearTimeout(t);
  }, [committedOrigin, committedDestination, pickupPlace, dropoffPlace, date, time, vehicle, triggerDualRouteCalculation]);

  // Populate default tomorrow date asynchronously on client mount (Next.js 16 + React 19 safe)
  useEffect(() => {
    if (!date) {
      const t = setTimeout(() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        setDate(d.toISOString().split("T")[0]);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [date]);

  // Distraction-free booking mode: notify document and floating components
  useEffect(() => {
    if (typeof window === "undefined") return;

    const el = document.getElementById("booking-quote-engine");
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const active = entry.isIntersecting;
        if (active) {
          document.body.classList.add("booking-mode-active");
        } else {
          document.body.classList.remove("booking-mode-active");
        }
        window.dispatchEvent(
          new CustomEvent("royal12_booking_mode", { detail: { active } })
        );
      },
      { threshold: 0.05 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      document.body.classList.remove("booking-mode-active");
      window.dispatchEvent(
        new CustomEvent("royal12_booking_mode", { detail: { active: false } })
      );
    };
  }, []);

  // Re-hydrate from Hero/Widget quick search when initialData changes
  useEffect(() => {
    if (!initialData) return;
    const t = setTimeout(() => {
      if (initialData.pickup) {
        setPickup(initialData.pickup);
        setCommittedOrigin(initialData.pickup);
        setPickupPlace({
          address: initialData.pickup,
          placeId: initialData.pickupPlaceId,
          lat: initialData.pickupLatLng?.lat,
          lng: initialData.pickupLatLng?.lng,
        });
      }
      if (initialData.dropoff) {
        setDropoff(initialData.dropoff);
        setCommittedDestination(initialData.dropoff);
        setDropoffPlace({
          address: initialData.dropoff,
          placeId: initialData.dropoffPlaceId,
          lat: initialData.dropoffLatLng?.lat,
          lng: initialData.dropoffLatLng?.lng,
        });
      }
      setSelectedRouteType("standard");
      if (initialData.date) setDate(initialData.date);
      if (initialData.time) setTime(initialData.time);
      if (initialData.vehicle) {
        const nextCat = normalizeVehicleCategory(initialData.vehicle);
        setVehicle(nextCat);
        if (nextCat === "Black") {
          setPassengers((p) => Math.min(p, pricingConfig.blackMaxPassengers));
        }
      }
      if (initialData.passengers) {
        const nextCat = normalizeVehicleCategory(initialData.vehicle || vehicle);
        const cap = nextCat === "Black" ? pricingConfig.blackMaxPassengers : pricingConfig.blackSuvMaxPassengers;
        setPassengers(Math.min(initialData.passengers, cap));
      }
      if (initialData.luggage) setLuggage(initialData.luggage);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData]);

  // Independent Vehicle Pricing Engine (Black SUV & Black):
  // - Black SUV: MAX(40, 18 + (DistanceKM * 3.00) + (DurationMinutes * 0.60))
  // - Black:     MAX(35, 12 + (DistanceKM * 2.30) + (DurationMinutes * 0.50))
  const activeCategoryRates = useMemo(
    () => getCategoryPricingRates(vehicle, pricingConfig),
    [vehicle, pricingConfig]
  );

  // CRITICAL: Standard ride fare is ALWAYS computed from the Standard Route distance & duration!
  const standardFareCalc = useMemo(
    () =>
      calculateStandardFare(tripDistanceKm, tripDurationMin, pricingConfig, vehicle, {
        pickup,
        dropoff,
      }),
    [tripDistanceKm, tripDurationMin, pricingConfig, vehicle, pickup, dropoff]
  );

  const activeExpressTollQuote: ExpressCategoryTollQuote | null = useMemo(() => {
    if (!express407Option?.available) return null;
    return express407Option.tollByCategory[vehicle] || null;
  }, [express407Option, vehicle]);

  const effectiveRouteType: RouteOptionType =
    selectedRouteType === "express_407" && express407Option?.available
      ? "express_407"
      : "standard";

  const activeDisplayDistanceKm =
    effectiveRouteType === "express_407" && express407Option
      ? express407Option.distanceKm
      : tripDistanceKm;
  const activeDisplayDurationMin =
    effectiveRouteType === "express_407" && express407Option
      ? express407Option.durationMin
      : tripDurationMin;
  const activeDisplayPolyline =
    effectiveRouteType === "express_407" && express407Option?.polyline
      ? express407Option.polyline
      : routePolyline;

  const isOfferLocked =
    activeOffer !== null &&
    normalizeVehicleCategory(activeOffer.vehicle) === vehicle &&
    (activeOffer.status === "Accepted" || activeOffer.status === "Counter Offer Accepted") &&
    typeof activeOffer.agreedFare === "number" &&
    activeOffer.agreedFare > 0;

  const negotiationBounds = useMemo(
    () => getNegotiationBounds(standardFareCalc.standardFare, pricingConfig, vehicle),
    [standardFareCalc.standardFare, pricingConfig, vehicle]
  );

  const fareBreakdown = useMemo(
    () =>
      calculateFareBreakdown({
        standardFare: standardFareCalc.standardFare,
        agreedNegotiatedFare: isOfferLocked ? activeOffer.agreedFare : null,
        couponCode: couponApplied ? couponCode : null,
        tipOption,
        customTipAmount: tipOption === "custom" ? parseFloat(customTip) || 0 : 0,
        pickup,
        dropoff,
        config: pricingConfig,
        vehicleCategory: vehicle,
        routeType: effectiveRouteType,
        expressTollAmount:
          effectiveRouteType === "express_407"
            ? activeExpressTollQuote?.estimatedTollCad ?? null
            : 0,
        tollPendingConfirmation:
          effectiveRouteType === "express_407" &&
          activeExpressTollQuote?.status !== "verified",
      }),
    [
      standardFareCalc.standardFare,
      isOfferLocked,
      activeOffer,
      couponApplied,
      couponCode,
      tipOption,
      customTip,
      pickup,
      dropoff,
      pricingConfig,
      vehicle,
      effectiveRouteType,
      activeExpressTollQuote,
    ]
  );

  const hasRouteEntered = Boolean(
    pickup.trim().length >= 3 && dropoff.trim().length >= 3 && tripDistanceKm > 0
  );

  const baseJourneyFare = fareBreakdown.activeRideFare;
  const discountAmount = fareBreakdown.couponDiscountAmount;
  const hstTax = fareBreakdown.hstTax;
  const tipAmount = fareBreakdown.tipAmount;
  const finalPayableTotal = fareBreakdown.finalPayableTotal;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMessage(null);
    if (isOfferLocked && !pricingConfig.allowCouponsOnNegotiatedFares) {
      setCouponApplied(false);
      setCouponMessage("Coupons cannot be stacked with negotiated fares.");
      return;
    }
    const normalized = couponCode.trim().toUpperCase();
    if (normalized === "ROYAL12VIP" || normalized === "ROYAL10" || normalized === "FIRST10") {
      setCouponApplied(true);
      setCouponMessage("10% First-Ride coupon applied (subject to applicable minimum tariff).");
    } else {
      setCouponApplied(false);
      setCouponMessage("Invalid coupon code. Try 'ROYAL10' for 10% off your first ride.");
    }
  };

  // Listen for explicit "Book Black SUV" / "Book Black" CTA clicks & ?vehicle= deep links
  useEffect(() => {
    const applySelectedVehicle = (rawVehicle?: string | null) => {
      const nextCat = normalizeVehicleCategory(rawVehicle);
      setVehicle(nextCat);
      setStep(1);
      if (nextCat === "Black") {
        setPassengers((p) => Math.min(p, pricingConfig.blackMaxPassengers));
      }
      if (activeOffer && normalizeVehicleCategory(activeOffer.vehicle) !== nextCat) {
        setActiveOffer(null);
        setOfferNotice(null);
        setOfferError(null);
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("royal12_active_offer_id");
        }
      }
    };

    const onSelectVehicle = (ev: Event) => {
      const customEv = ev as CustomEvent<{ vehicle?: string }>;
      applySelectedVehicle(customEv.detail?.vehicle);
    };

    window.addEventListener("royal12_select_vehicle", onSelectVehicle);
    return () => window.removeEventListener("royal12_select_vehicle", onSelectVehicle);
  }, [activeOffer, pricingConfig.blackMaxPassengers]);

  // Handle cross-page navigation from /fleet/?vehicle=...#booking-quote-engine
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramVehicle = params.get("vehicle");
    const hasHash = window.location.hash === "#booking-quote-engine";
    if (paramVehicle || hasHash) {
      const t = setTimeout(() => {
        if (paramVehicle) {
          const nextCat = normalizeVehicleCategory(paramVehicle);
          setVehicle(nextCat);
          if (nextCat === "Black") {
            setPassengers((p) => Math.min(p, pricingConfig.blackMaxPassengers));
          }
        }
        if (hasHash) {
          document
            .getElementById("booking-quote-engine")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 150);
      return () => clearTimeout(t);
    }
  }, [pricingConfig.blackMaxPassengers]);

  // Listen for explicit "Claim 10% Off" click from the First-Ride Welcome Banner
  useEffect(() => {
    const onClaimPromo = (ev: Event) => {
      const customEv = ev as CustomEvent<{ code?: string }>;
      const code = (customEv.detail?.code || "ROYAL10").toUpperCase();
      setCouponCode(code);
      if (isOfferLocked && !pricingConfig.allowCouponsOnNegotiatedFares) {
        setCouponApplied(false);
        setCouponMessage("Coupons cannot be stacked with negotiated fares.");
      } else {
        setCouponApplied(true);
        setCouponMessage(
          `10% First-Ride welcome offer (${code}) applied! Subject to applicable minimum tariff.`
        );
      }
    };
    window.addEventListener("royal12_claim_promo", onClaimPromo);
    return () => window.removeEventListener("royal12_claim_promo", onClaimPromo);
  }, [isOfferLocked, pricingConfig.allowCouponsOnNegotiatedFares]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setOfferError(null);
    setOfferNotice(null);

    const parsedOffer = parseFloat(proposedFareInput);
    if (!Number.isFinite(parsedOffer) || parsedOffer <= 0) {
      setOfferError("Please enter a valid fare amount in CAD.");
      return;
    }
    const offerNameErr = validateCustomerName(customerName);
    const offerPhoneErr = validateMobileNumber(customerPhone);
    const offerEmailErr = validateCustomerEmail(customerEmail);
    if (offerNameErr || offerPhoneErr || offerEmailErr) {
      setOfferError(offerNameErr || offerPhoneErr || offerEmailErr);
      return;
    }

    setOfferSubmitting(true);
    try {
      const res = await fetch("/api/offers/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          pickup,
          dropoff,
          date,
          time,
          vehicle,
          passengers,
          luggage,
          flightNumber,
          specialRequests,
          distanceKm: tripDistanceKm,
          durationMin: tripDurationMin,
          proposedFare: parsedOffer,
          routeQuoteToken,
        }),
      });
      const data = await res.json();
      if (!data.success || !data.offer) {
        setOfferError(data.error || "Unable to submit your offer. Please check the permitted fare range.");
        return;
      }

      // Direct browser Formspree submission (clean URL-free fields so it lands straight in Inbox)
      fetch("https://formspree.io/f/myewalgy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          offerRef: data.offer.id || "OFFER",
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          _replyto: customerEmail,
          pickup,
          dropoff,
          date,
          time,
          passengers: String(passengers),
          luggage: String(luggage),
          vehicle,
          proposedFare: `${parsedOffer.toFixed(2)} CAD`,
          _subject: `New Ride Offer ${data.offer.id || ""} from ${customerName}`.trim(),
        }),
      }).catch((err) => console.warn("Formspree offer dispatch notice:", err));

      setActiveOffer(data.offer as ActiveRideOffer);
      setShowMakeOffer(false);
      setOfferNotice(
        data.message ||
          "Your offer has been submitted. You will receive a notification once your offer has been reviewed."
      );
      try {
        sessionStorage.setItem("royal12_active_offer_id", data.offer.id);
      } catch {
        // ignore storage restriction
      }
    } catch {
      setOfferError("Network error while submitting your offer. Please try again.");
    } finally {
      setOfferSubmitting(false);
    }
  };

  const handleCustomerOfferDecision = async (action: "accept_counter" | "decline_counter" | "cancel") => {
    if (!activeOffer) return;
    setOfferActionLoading(true);
    setOfferError(null);
    try {
      const res = await fetch(`/api/offers/${encodeURIComponent(activeOffer.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          actor: "customer",
          customerEmail: activeOffer.customerEmail,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setOfferError(data.error || "Could not update offer.");
        if (data.offer) setActiveOffer(data.offer);
        return;
      }
      setActiveOffer(data.offer as ActiveRideOffer);
      if (action === "accept_counter") {
        if (!pricingConfig.allowCouponsOnNegotiatedFares) {
          setCouponApplied(false);
          setCouponCode("");
        }
        setOfferNotice(
          `Counter-offer of $${Number(data.offer.agreedFare).toFixed(2)} CAD accepted! Complete your booking below.`
        );
      } else if (action === "decline_counter") {
        setOfferNotice("Counter-offer declined. You may submit a revised offer or book at the standard fare.");
      } else {
        setOfferNotice("Offer cancelled. You may submit a new offer or book at the standard fare.");
      }
    } catch {
      setOfferError("Network error while responding to offer.");
    } finally {
      setOfferActionLoading(false);
    }
  };

  const handleResetOfferForStandard = () => {
    setActiveOffer(null);
    setShowMakeOffer(false);
    setOfferError(null);
    setOfferNotice(null);
    try {
      sessionStorage.removeItem("royal12_active_offer_id");
    } catch {
      // ignore
    }
  };

  const handleCompleteBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted) {
      setSubmitError("Please accept the 24/7 service terms and 24-hour cancellation policy below to confirm.");
      return;
    }
    if (!customerName?.trim() || !customerPhone?.trim()) {
      setStep2Errors({
        name: !customerName?.trim() ? "Please enter your full name." : undefined,
        phone: !customerPhone?.trim() ? "Please enter your mobile phone number." : undefined,
      });
      setStep(2);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const generatedRef = "R12-" + Math.floor(100000 + Math.random() * 900000);
      const res = await fetch("/api/bookings/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          isVerified: Boolean(user?.isVerified),
          bookingRef: generatedRef,
          pickup,
          dropoff,
          date,
          time,
          vehicle,
          passengers,
          luggage,
          flightNumber,
          specialRequests,
          customerName,
          customerEmail,
          customerPhone,
          tripDistanceKm,
          tripDurationMin,
          routeType: effectiveRouteType,
          couponCode: couponApplied ? couponCode : null,
          tipOption,
          customTipAmount: tipOption === "custom" ? parseFloat(customTip) || 0 : 0,
          routeQuoteToken,
          offerId: isOfferLocked && activeOffer ? activeOffer.id : null,
          fareLockToken: isOfferLocked && activeOffer ? activeOffer.fareLockToken : null,
          paymentMethod: fareBreakdown.tollPendingConfirmation ? "pending-toll" : paymentMethod,
          paymentStatus: fareBreakdown.tollPendingConfirmation
            ? "Pending Toll Confirmation"
            : "Pending Verification",
          policyAgreed: true,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const authoritativeTotal =
          typeof data.fareBreakdown?.finalPayableTotal === "number"
            ? data.fareBreakdown.finalPayableTotal
            : finalPayableTotal;
        setConfirmedServerTotal(authoritativeTotal);

        if (isOfferLocked && activeOffer) {
          setActiveOffer({
            ...activeOffer,
            status: "Booking Confirmed",
            bookingRef: data.bookingRef || generatedRef,
          });
          try {
            sessionStorage.removeItem("royal12_active_offer_id");
          } catch {
            // ignore
          }
        }

        // Direct browser Formspree submission with clean URL-free individual fields (avoids Formspree spam filters)
        const refId = data.bookingRef || generatedRef;
        const routeSummary =
          effectiveRouteType === "express_407"
            ? fareBreakdown.tollPendingConfirmation
              ? "407 Express Route (Toll pending admin confirmation)"
              : `407 Express Route (Est. Toll ${Number(fareBreakdown.expressTollAmount || 0).toFixed(2)} CAD)`
            : "Standard Route (No 407 Tolls)";

        try {
          await fetch("https://formspree.io/f/myewalgy", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              bookingRef: refId,
              name: customerName,
              phone: customerPhone,
              email: customerEmail || "not-provided@royaltwelvelimo.com",
              _replyto: customerEmail || "royaltwelve.ca@gmail.com",
              pickup,
              dropoff,
              date,
              time,
              passengers: String(passengers),
              luggage: String(luggage),
              vehicle,
              routeOption: routeSummary,
              totalFare: `${authoritativeTotal.toFixed(2)} CAD`,
              paymentMethod,
              flightNumber: flightNumber || "N/A",
              specialRequests: specialRequests || "None",
              _subject: `New Booking ${refId} from ${customerName}`,
            }),
          });
        } catch (err) {
          console.warn("Formspree client dispatch notice:", err);
        }

        setBookingRef(data.bookingRef || generatedRef);
        setStep(4);
      } else {
        setSubmitError(data.error || "Failed to confirm reservation. Please try again.");
      }
    } catch (err: unknown) {
      console.error("Booking submission error:", err);
      setSubmitError("Network error while confirming booking. Please retry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyInteracEmail = () => {
    navigator.clipboard.writeText("royaltwelve.ca@gmail.com");
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  return (
    <section id="booking-quote-engine" className="py-24 scroll-mt-24 bg-[var(--bg-primary)] relative border-t border-[var(--border-subtle)] transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading with Spring Pop */}
        <ScrollReveal direction="up" distance={35} className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)]">
            Verified Route & Transparent Pricing
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mt-2">
            Chauffeur Booking & Quote Engine
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2">
            Real driving route estimation, guaranteed flat pricing, and manual administrative confirmation.
          </p>
        </ScrollReveal>

        {/* Stepper Progress */}
        <PopCard delay={0.1} yDistance={25} hoverY={-2} className="w-full max-w-xl mx-auto mb-8 sm:mb-10 px-2 text-xs">
          <div className="flex items-center justify-between">
            {[
              { num: 1, label: "Route & Quote", shortLabel: "Route" },
              { num: 2, label: "Passenger Info", shortLabel: "Details" },
              { num: 3, label: "Payment Preference", shortLabel: "Payment" },
              { num: 4, label: "Confirmation", shortLabel: "Confirm" },
            ].map((s) => (
              <div key={s.num} className="flex flex-col items-center flex-1 text-center">
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-colors ${step === s.num
                    ? "bg-[var(--accent-gold)] text-black shadow-lg shadow-[var(--accent-gold)]/30"
                    : step > s.num
                      ? "bg-emerald-500 text-black"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                    }`}
                >
                  {step > s.num ? "✓" : s.num}
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] mt-1.5 font-medium leading-tight truncate max-w-[68px] sm:max-w-none ${step === s.num ? "text-[var(--accent-gold)] font-bold" : "text-[var(--text-secondary)]"
                    }`}
                >
                  <span className="sm:hidden">{s.shortLabel}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
              </div>
            ))}
          </div>
        </PopCard>

        {/* Subtle Dismissible Gold Highway 407 ETR Info Strip */}
        {show407InfoStrip && (
          <div
            data-testid="hwy407-info-strip"
            className="mb-6 px-4 py-3 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-gold)]/35 flex items-start sm:items-center justify-between gap-3 text-xs shadow-sm"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <Zap className="w-4 h-4 text-[var(--accent-gold)] flex-shrink-0 mt-0.5 sm:mt-0" />
              <p className="text-[var(--text-primary)] leading-relaxed">
                <span className="font-semibold text-[var(--accent-gold)]">Save time with Highway 407 ETR.</span>{" "}
                Optional express routes are available with additional estimated toll charges displayed before booking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShow407InfoStrip(false)}
              aria-label="Dismiss Highway 407 ETR notice"
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors flex-shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* STEP 1: ROUTE & QUOTE BREAKDOWN */}
        {step === 1 && (
          <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-10 shadow-[var(--shadow-luxury)] transition-colors duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Route Form Left */}
              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[var(--accent-gold)]" />
                  <span>Trip Route & Vehicle Specifications</span>
                </h3>

                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                      Pickup Address (GTA / Airport)
                    </label>
                    <AddressAutocompleteInput
                      id="booking-pickup-input"
                      value={pickup}
                      onChangeText={(val) => setPickup(val)}
                      onSelectPlace={(place) => {
                        setPickup(place.address);
                        setPickupPlace(place);
                        setCommittedOrigin(place.address);
                        setSelectedRouteType("standard");
                      }}
                      placeholder="Airport, Hotel, Postal Code or Street Address"
                      iconColorClassName="text-emerald-500"
                      inputClassName="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
                      ariaLabel="Pickup Address"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                      Drop-off Address
                    </label>
                    <AddressAutocompleteInput
                      id="booking-dropoff-input"
                      value={dropoff}
                      onChangeText={(val) => setDropoff(val)}
                      onSelectPlace={(place) => {
                        setDropoff(place.address);
                        setDropoffPlace(place);
                        setCommittedDestination(place.address);
                        setSelectedRouteType("standard");
                      }}
                      placeholder="Destination Address, Hotel, Landmark or Postal Code"
                      iconColorClassName="text-[var(--accent-gold)]"
                      inputClassName="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
                      ariaLabel="Drop-off Address"
                    />
                  </div>

                  {(pickup.trim() !== committedOrigin.trim() ||
                    dropoff.trim() !== committedDestination.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPickupPlace({ address: pickup.trim() });
                        setDropoffPlace({ address: dropoff.trim() });
                        setCommittedOrigin(pickup.trim());
                        setCommittedDestination(dropoff.trim());
                        setSelectedRouteType("standard");
                      }}
                      className="w-full py-2 px-3 rounded-xl text-xs font-semibold gold-button-outline flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCalculatingRoute ? "animate-spin" : ""}`} />
                      <span>Calculate Live Route &amp; Express 407 Options</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                        Pickup Time
                      </label>
                      <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>

                  {/* Vehicle Options: Black SUV & Black */}
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase flex items-center justify-between">
                      <span>Select Vehicle</span>
                    </label>

                    <div
                      data-testid="vehicle-options-grid"
                      className="grid grid-cols-2 gap-3"
                    >
                      {(["Black SUV", "Black"] as const).map((option) => {
                        const isSelected = vehicle === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              setVehicle(option);
                              const nextMaxPax =
                                option === "Black"
                                  ? pricingConfig.blackMaxPassengers
                                  : pricingConfig.blackSuvMaxPassengers;
                              if (passengers > nextMaxPax) {
                                setPassengers(nextMaxPax);
                              }
                              if (activeOffer && normalizeVehicleCategory(activeOffer.vehicle) !== option) {
                                setActiveOffer(null);
                                setOfferNotice(null);
                                setOfferError(null);
                                if (typeof window !== "undefined") {
                                  sessionStorage.removeItem("royal12_active_offer_id");
                                }
                              }
                            }}
                            className={`px-3 py-3.5 sm:p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 sm:gap-2 ${
                              isSelected
                                ? "bg-[var(--bg-secondary)] border-[var(--accent-gold)] shadow-md shadow-[var(--accent-gold)]/10 ring-1 ring-[var(--accent-gold)]/70"
                                : "bg-[var(--bg-secondary)]/60 border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50 text-[var(--text-secondary)]"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 sm:gap-2.5">
                              <Car
                                className={`w-4 h-4 flex-shrink-0 ${
                                  isSelected
                                    ? "text-[var(--accent-gold)]"
                                    : "text-[var(--text-secondary)]"
                                }`}
                              />
                              <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] whitespace-nowrap">
                                {option}
                              </span>
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Additional Vehicle Request */}
                    <div
                      data-testid="custom-vehicle-request-card"
                      className="p-4 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/40 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          Looking for a different vehicle? Contact us with your requirements, and we&rsquo;ll do our best to arrange your preferred vehicle, subject to availability.
                        </p>
                        <a
                          href={`https://wa.me/14372149283?text=${encodeURIComponent(
                            `Hello Royal Twelve Limo, I am looking for a different vehicle.${pickup ? ` Pickup: ${pickup}.` : ""}${dropoff ? ` Drop-off: ${dropoff}.` : ""}${date ? ` Date: ${date} ${time}.` : ""}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold gold-button-outline text-center whitespace-nowrap cursor-pointer flex-shrink-0 sm:self-center inline-flex items-center justify-center"
                        >
                          Request Another Vehicle
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Smart Dual-Route Selector: Hidden until both pickup & drop-off are entered (no $40/0km placeholder) */}
                  {hasRouteEntered ? (
                  <div className="space-y-2.5" data-testid="route-options-section">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                        Choose Your Route
                      </label>
                      {isCalculatingRoute && (
                        <span className="text-[11px] text-[var(--accent-gold)] flex items-center gap-1.5">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Comparing traffic-aware routes...</span>
                        </span>
                      )}
                    </div>

                    <div
                      className={`grid grid-cols-1 ${
                        express407Option?.available ? "sm:grid-cols-2" : ""
                      } gap-3`}
                    >
                      {/* OPTION A: STANDARD ROUTE (Default Verified Toll-Free) */}
                      <div
                        data-testid="route-option-standard"
                        className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                          effectiveRouteType === "standard"
                            ? "bg-[var(--bg-secondary)] border-[var(--accent-gold)] ring-1 ring-[var(--accent-gold)]/60 shadow-md shadow-[var(--accent-gold)]/10"
                            : "bg-[var(--bg-secondary)]/60 border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                              Option A: Standard Route
                            </span>
                            {standardRouteOption?.isVerifiedTollFree && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 whitespace-nowrap">
                                No Tolls
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {isCalculatingRoute ? "..." : `${tripDistanceKm} km`}
                            </span>
                            <span>•</span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {isCalculatingRoute ? "Calculating..." : `${tripDurationMin} mins`}
                            </span>
                          </div>
                          {standardRouteOption?.uses407EastTollFree && (
                            <p className="text-[10px] text-emerald-500">
                              Includes toll-free Hwy 407 East ({standardRouteOption.tollFree407EastKm} km, O. Reg. 76/25).
                            </p>
                          )}
                          <div className="pt-1 flex items-baseline justify-between text-xs">
                            <span className="text-[var(--text-secondary)]">Standard Ride Fare:</span>
                            <strong className="text-sm text-[var(--accent-gold)]">
                              ${baseJourneyFare.toFixed(2)} CAD
                            </strong>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedRouteType("standard")}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            effectiveRouteType === "standard"
                              ? "bg-[var(--accent-gold)] text-black shadow-sm"
                              : "bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)]"
                          }`}
                        >
                          {effectiveRouteType === "standard" && <Check className="w-3.5 h-3.5" />}
                          <span>{effectiveRouteType === "standard" ? "Selected — Standard Route" : "Select Route"}</span>
                        </button>
                      </div>

                      {/* OPTION B: 407 EXPRESS ROUTE (Explicit Selection Only — Hidden When No Useful 407 Alternative Exists) */}
                      {express407Option?.available && activeExpressTollQuote && (
                        <div
                          data-testid="route-option-express407"
                          className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                            effectiveRouteType === "express_407"
                              ? "bg-[var(--bg-secondary)] border-[var(--accent-gold)] ring-1 ring-[var(--accent-gold)]/70 shadow-md shadow-[var(--accent-gold)]/15"
                              : "bg-[var(--bg-secondary)]/60 border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-1">
                                <Zap className="w-3.5 h-3.5" />
                                <span>Option B: 407 Express</span>
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/35 whitespace-nowrap">
                                Save ~{express407Option.timeSavingsMin} min
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {express407Option.distanceKm} km
                              </span>
                              <span>•</span>
                              <span className="font-semibold text-emerald-500">
                                {express407Option.durationMin} mins
                              </span>
                            </div>

                            {activeExpressTollQuote.status === "verified" &&
                            typeof activeExpressTollQuote.estimatedTollCad === "number" ? (
                              <div className="pt-1 space-y-0.5 text-[11px]">
                                <div className="flex justify-between text-[var(--text-secondary)]">
                                  <span>Standard Ride Fare:</span>
                                  <span>${baseJourneyFare.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-[var(--accent-gold)] font-medium">
                                  <span>Est. 407 ETR Toll:</span>
                                  <span>+${activeExpressTollQuote.estimatedTollCad.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pt-1 border-t border-[var(--border-subtle)]/70 font-bold text-xs text-[var(--text-primary)]">
                                  <span>Express Fare (Pre-Tax):</span>
                                  <span className="text-[var(--accent-gold)]">
                                    ${(baseJourneyFare + activeExpressTollQuote.estimatedTollCad).toFixed(2)} CAD
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="pt-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-400 font-medium">
                                407 Express Route — Toll price pending confirmation.
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedRouteType("express_407")}
                            className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              effectiveRouteType === "express_407"
                                ? "bg-[var(--accent-gold)] text-black shadow-sm"
                                : "bg-[var(--bg-card)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/50 hover:bg-[var(--accent-gold)] hover:text-black"
                            }`}
                          >
                            {effectiveRouteType === "express_407" && <Check className="w-3.5 h-3.5" />}
                            <span>
                              {effectiveRouteType === "express_407"
                                ? "Selected — 407 Express"
                                : "Select Express Route"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  ) : isCalculatingRoute ? (
                    <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/35 flex items-center gap-2 text-xs text-[var(--accent-gold)]">
                      <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0" />
                      <span>Calculating your flat rate and traffic-aware route...</span>
                    </div>
                  ) : null}

                  {routeError && (
                    <div className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5">
                      {routeError}
                    </div>
                  )}

                  {/* Interactive Live Google Map View (renders exact selected route polyline) */}
                  <div className="pt-1">
                    <InteractiveRouteMap
                      origin={pickup}
                      destination={dropoff}
                      polyline={activeDisplayPolyline}
                      distanceKm={activeDisplayDistanceKm}
                      durationMin={activeDisplayDurationMin}
                      routeBadge={
                        effectiveRouteType === "express_407"
                          ? "407 Express Route"
                          : standardRouteOption?.isVerifiedTollFree
                            ? "Standard • Verified No Tolls"
                            : "Standard Route"
                      }
                      strokeColor={effectiveRouteType === "express_407" ? "#F5A623" : "#D4AF63"}
                    />
                  </div>
                </div>
              </div>

              {/* Price Breakdown Right */}
              <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-6 flex flex-col justify-between space-y-5">
                <div>
                  <div className="pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Fare Breakdown
                    </h4>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-sans font-semibold text-[var(--text-secondary)]">CAD</span>
                    </div>
                  </div>

                  {/* Trust & Airport Wait Time Strip */}
                  <div className="mt-3 space-y-2">
                    <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-500 leading-snug">
                      <Plane className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>Pearson pickup: Terminal 1 and Terminal 3. We track your flight and meet you at arrivals. 45 minutes free wait.</span>
                    </div>
                    <a
                      href="https://g.page/r/CQYyYgEgZId3EBM/review"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/35 hover:border-[var(--accent-gold)] text-[11px] transition-colors"
                    >
                      <span className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--text-primary)]">
                        <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623] flex-shrink-0" />
                        <span>5.0 rating on Google • 6&nbsp;passengers, 6&nbsp;bags, one price • Black SUV</span>
                      </span>
                    </a>
                    <div className="px-3 py-1.5 rounded-xl bg-[var(--accent-gold)]/10 border border-[var(--accent-gold)]/30 text-[11px] font-medium text-[var(--text-primary)] space-y-0.5">
                      <p className="text-[var(--accent-gold)] font-semibold">Free child seat on request — mention it when booking.</p>
                      <p className="text-[10.5px] text-[var(--text-secondary)]">No holiday surge. Flat rate locked in before your trip.</p>
                    </div>
                  </div>

                  {/* Active Negotiated Fare Locked Banner */}
                  {isOfferLocked && activeOffer && (
                    <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-emerald-500 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Agreed Negotiated Fare Locked</span>
                        </span>
                        <span className="text-[10px] font-mono text-[var(--text-secondary)]">{activeOffer.id}</span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Standard fare ${activeOffer.originalFare.toFixed(2)} → Agreed{" "}
                        <strong className="text-[var(--text-primary)]">${baseJourneyFare.toFixed(2)} CAD</strong> (plus applicable taxes &amp; fees).
                      </p>
                    </div>
                  )}

                  {!hasRouteEntered && !isOfferLocked ? (
                    <div className="my-5 p-5 rounded-2xl bg-[var(--bg-card)] border border-dashed border-[var(--accent-gold)]/45 text-center space-y-2.5">
                      <MapPin className="w-7 h-7 text-[var(--accent-gold)] mx-auto" />
                      <p className="font-display text-base font-bold text-[var(--text-primary)]">
                        Enter pickup and drop-off for your flat rate.
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        Nearby Mississauga pickup within 18&nbsp;km: <strong className="text-[var(--accent-gold)]">$85 flat</strong>. With <strong className="text-emerald-500">ROYAL10</strong> you pay <strong className="text-[var(--text-primary)]">$86.45 including HST</strong>. Farther areas extra — final flat rate confirmed before booking.
                      </p>
                    </div>
                  ) : (
                  <div className="space-y-2.5 py-4 text-xs">
                    <div className="flex justify-between text-[var(--text-primary)] font-semibold">
                      <span>
                        {isOfferLocked
                          ? `Agreed ${vehicle} Ride Fare`
                          : standardFareCalc.mississaugaFlatPromoApplied
                            ? `Mississauga Flat Rate (${vehicle} • Within ${pricingConfig.mississaugaPromoMaxKm} km)`
                            : `Standard ${vehicle} Fare`}
                      </span>
                      <span>${baseJourneyFare.toFixed(2)}</span>
                    </div>

                    {!isOfferLocked && (
                      <div className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-card)]/70 rounded-lg px-2.5 py-1.5 border border-[var(--border-subtle)]/70 space-y-0.5">
                        {standardFareCalc.mississaugaFlatPromoApplied ? (
                          <>
                            <div className="flex justify-between">
                              <span>Mississauga Special Flat Fare (≤ {pricingConfig.mississaugaPromoMaxKm} km • {tripDistanceKm} km route)</span>
                              <span className="text-[var(--accent-gold)] font-semibold">Flat Rate</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span>Max {activeCategoryRates.maxPassengers} Pax • 10% First-Ride Coupon Eligible • No Surge</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex justify-between">
                              <span>Base ${activeCategoryRates.baseFare.toFixed(2)} + {tripDistanceKm} km × ${activeCategoryRates.perKmRate.toFixed(2)} + {tripDurationMin} min × ${activeCategoryRates.perMinuteRate.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span>Min Fare: ${activeCategoryRates.minimumStandardFare.toFixed(2)} CAD • Max {activeCategoryRates.maxPassengers} Pax • No Surge</span>
                              {standardFareCalc.minimumApplied && (
                                <span className="text-[var(--accent-gold)] font-semibold">Min Applied</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {fareBreakdown.couponDiscountAmount > 0 && (
                      <div className="flex justify-between text-emerald-500 font-semibold">
                        <span>10% First-Ride Discount ({fareBreakdown.couponCode})</span>
                        <span>-${discountAmount.toFixed(2)}</span>
                      </div>
                    )}

                    {fareBreakdown.airportFee > 0 && (
                      <div className="flex justify-between text-[var(--text-secondary)]">
                        <span>Airport Terminal / Staging Fee</span>
                        <span>${fareBreakdown.airportFee.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Ontario HST ({Math.round(pricingConfig.hstRate * 100)}%)</span>
                      <span>${hstTax.toFixed(2)}</span>
                    </div>

                    {effectiveRouteType === "express_407" && (
                      <div className="p-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-gold)]/35 space-y-1">
                        <div className="flex justify-between items-center text-[var(--accent-gold)] font-bold">
                          <span className="flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5" />
                            <span>Highway 407 ETR Toll (Pass-Through)</span>
                          </span>
                          <span>
                            {fareBreakdown.tollPendingConfirmation || fareBreakdown.expressTollAmount === null
                              ? "Pending Confirmation"
                              : `+$${fareBreakdown.expressTollAmount.toFixed(2)}`}
                          </span>
                        </div>
                        {activeExpressTollQuote && (
                          <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                            {fareBreakdown.tollPendingConfirmation
                              ? "407 Express Route — Toll price pending confirmation. Dispatch will verify the toll and request your approval prior to payment."
                              : activeExpressTollQuote.breakdownSummary}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Gratuity Selector */}
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <div className="flex items-center justify-between mb-2 text-xs">
                        <span className="text-[var(--accent-gold)] font-semibold">Optional Gratuity:</span>
                        <span className="text-[var(--text-primary)] font-bold">${tipAmount.toFixed(2)} CAD</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                        {[
                          { label: "No Tip", value: "0" },
                          { label: "10%", value: "10" },
                          { label: "15%", value: "15" },
                          { label: "20%", value: "20" },
                          { label: "Custom", value: "custom" },
                        ].map((t) => (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => setTipOption(t.value as "0" | "10" | "15" | "20" | "custom")}
                            className={`py-1.5 px-1 rounded-lg text-[11px] font-medium transition-colors text-center whitespace-nowrap cursor-pointer ${tipOption === t.value
                              ? "bg-[var(--accent-gold)] text-black font-bold shadow-sm"
                              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                              }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {tipOption === "custom" && (
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="text-xs text-[var(--text-secondary)] font-medium whitespace-nowrap">
                            Custom Tip ($):
                          </span>
                          <div className="relative flex-1">
                            <span className="absolute left-3 top-2 text-xs text-[var(--accent-gold)] font-bold">$</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="e.g. 15"
                              value={customTip}
                              onChange={(e) => setCustomTip(e.target.value)}
                              className="w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg pl-7 pr-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Total Amount */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] flex items-baseline justify-between">
                      <span className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                        {fareBreakdown.tollPendingConfirmation ? "Base Total (+ Pending Toll)" : "Payable Fare"}
                      </span>
                      <div className="text-right">
                        <div className="text-2xl font-extrabold text-[var(--accent-gold)]">
                          ${finalPayableTotal.toFixed(2)}
                          {fareBreakdown.tollPendingConfirmation && (
                            <span className="text-xs font-bold text-amber-400 ml-1">+ Toll</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          {effectiveRouteType === "express_407"
                            ? fareBreakdown.tollPendingConfirmation
                              ? "CAD • Admin will confirm 407 ETR toll first"
                              : "CAD • Includes 13% HST & Est. 407 ETR Toll"
                            : "CAD • Includes 13% HST"}
                        </div>
                      </div>
                    </div>

                    {/* Mandatory Fees & Tariff Disclosure */}
                    <div className="text-[10px] text-[var(--text-secondary)] flex items-start gap-1.5 pt-1 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0 mt-0.5" />
                      <span>{fareBreakdown.tollsNotice}</span>
                    </div>
                  </div>
                  )}

                  {/* Coupon Form (disabled on negotiated fares unless enabled by admin) */}
                  {(!isOfferLocked || pricingConfig.allowCouponsOnNegotiatedFares) ? (
                    <div>
                      <form onSubmit={handleApplyCoupon} className="pt-1 flex gap-2">
                        <input
                          type="text"
                          placeholder="Coupon Code (e.g. ROYAL10)"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          className="flex-1 min-w-0 bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 uppercase"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-gold)] text-xs font-semibold hover:bg-[var(--accent-gold)] hover:text-black transition-colors cursor-pointer"
                        >
                          Apply
                        </button>
                      </form>
                      {couponMessage && (
                        <p className={`text-[11px] mt-1.5 ${couponApplied ? "text-emerald-500" : "text-amber-500"}`}>
                          {couponMessage}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-card)]/60 px-3 py-2 rounded-xl border border-[var(--border-subtle)]">
                      Promotional coupons are not stackable with agreed negotiated fares.
                    </div>
                  )}
                </div>

                {/* TWO CLEAR CUSTOMER BOOKING OPTIONS */}
                <div className="space-y-3 pt-2 pb-4 sm:pb-0 border-t border-[var(--border-subtle)]">
                  {/* OPTION A: Book at Standard Fare (or Complete Locked Agreed Fare) */}
                  <button
                    type="button"
                    disabled={!hasRouteEntered && !isOfferLocked}
                    onClick={() => {
                      if (!hasRouteEntered && !isOfferLocked) return;
                      if (isOfferLocked && activeOffer && customerName && customerEmail && customerPhone) {
                        setStep(3);
                      } else {
                        setStep(2);
                      }
                    }}
                    className="w-full py-3.5 px-4 rounded-xl text-center text-xs sm:text-sm font-bold uppercase tracking-wider gold-button flex items-center justify-center gap-2 shadow-xl shadow-[var(--accent-gold)]/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>
                      {!hasRouteEntered && !isOfferLocked
                        ? "Enter Pickup & Drop-off to Book"
                        : isOfferLocked
                          ? `Book at Agreed Fare ($${baseJourneyFare.toFixed(2)})`
                          : `Continue to Reserve ($${finalPayableTotal.toFixed(2)} CAD)`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* ACTIVE OFFER STATUS & COUNTER-OFFER CARD */}
                  {activeOffer && activeOffer.status !== "Booking Confirmed" && (
                    <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/40 space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                          <span className="font-bold text-[var(--text-primary)]">Offer {activeOffer.id}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            activeOffer.status === "Accepted" || activeOffer.status === "Counter Offer Accepted"
                              ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                              : activeOffer.status === "Counter Offer Sent"
                                ? "bg-blue-500/15 text-blue-500 border-blue-500/40"
                                : activeOffer.status === "Rejected" ||
                                    activeOffer.status === "Expired" ||
                                    activeOffer.status === "Counter Offer Declined" ||
                                    activeOffer.status === "Cancelled"
                                  ? "bg-rose-500/15 text-rose-500 border-rose-500/40"
                                  : "bg-amber-500/15 text-amber-500 border-amber-500/40"
                          }`}
                        >
                          {activeOffer.status}
                        </span>
                      </div>

                      {offerNotice && (
                        <div className="p-2.5 rounded-xl bg-[var(--bg-secondary)] text-[11px] text-[var(--text-primary)] leading-relaxed">
                          {offerNotice}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-[var(--bg-secondary)]/70 p-2.5 rounded-xl">
                        <div>
                          <span className="text-[var(--text-secondary)] block">Standard Fare</span>
                          <span className="font-bold text-[var(--text-primary)]">${activeOffer.originalFare.toFixed(2)} CAD</span>
                        </div>
                        <div>
                          <span className="text-[var(--text-secondary)] block">Your Offer</span>
                          <span className="font-bold text-[var(--accent-gold)]">${activeOffer.proposedFare.toFixed(2)} CAD</span>
                        </div>
                      </div>

                      {/* Pending review actions */}
                      {activeOffer.status === "Pending" && (
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => refreshOfferStatus(activeOffer.id, false)}
                            className="inline-flex items-center gap-1 text-[var(--accent-gold)] font-semibold hover:underline cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Check Status</span>
                          </button>
                          <button
                            type="button"
                            disabled={offerActionLoading}
                            onClick={() => handleCustomerOfferDecision("cancel")}
                            className="text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer"
                          >
                            Cancel Offer
                          </button>
                        </div>
                      )}

                      {/* Counter Offer Received — Customer Accept or Decline */}
                      {activeOffer.status === "Counter Offer Sent" && activeOffer.counterOfferFare && (
                        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-2.5">
                          <div>
                            <div className="text-[11px] uppercase font-bold tracking-wider text-blue-500">
                              Driver Counter-Offer Received
                            </div>
                            <div className="text-lg font-extrabold text-[var(--text-primary)] mt-0.5">
                              ${activeOffer.counterOfferFare.toFixed(2)} CAD{" "}
                              <span className="text-[11px] font-normal text-[var(--text-secondary)]">+ applicable taxes/fees</span>
                            </div>
                            {activeOffer.reviewNote && (
                              <p className="text-[11px] text-[var(--text-secondary)] mt-1">{activeOffer.reviewNote}</p>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              type="button"
                              disabled={offerActionLoading}
                              onClick={() => handleCustomerOfferDecision("accept_counter")}
                              className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-400 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept ${activeOffer.counterOfferFare.toFixed(2)}</span>
                            </button>
                            <button
                              type="button"
                              disabled={offerActionLoading}
                              onClick={() => handleCustomerOfferDecision("decline_counter")}
                              className="flex-1 py-2 px-3 rounded-lg bg-[var(--bg-secondary)] border border-rose-500/40 text-rose-500 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Rejected / Expired / Declined — Revise or Book Standard */}
                      {(activeOffer.status === "Rejected" ||
                        activeOffer.status === "Expired" ||
                        activeOffer.status === "Counter Offer Declined" ||
                        activeOffer.status === "Cancelled") && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {pricingConfig.makeOfferEnabled && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveOffer(null);
                                setShowMakeOffer(true);
                                setOfferNotice(null);
                                setOfferError(null);
                              }}
                              className="flex-1 py-2 px-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/50 text-[var(--accent-gold)] font-semibold text-[11px] hover:bg-[var(--accent-soft)] cursor-pointer"
                            >
                              Submit Revised Offer
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleResetOfferForStandard}
                            className="flex-1 py-2 px-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold text-[11px] hover:border-[var(--accent-gold)] cursor-pointer"
                          >
                            Book Standard Fare
                          </button>
                        </div>
                      )}

                      {isOfferLocked && (
                        <button
                          type="button"
                          onClick={handleResetOfferForStandard}
                          className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                        >
                          Switch back to Standard Fare
                        </button>
                      )}
                    </div>
                  )}

                  {/* OPTION B: Make Your Own Offer (Optional — Configurable from Backend) */}
                  {pricingConfig.makeOfferEnabled && !isOfferLocked && (!activeOffer || activeOffer.status === "Booking Confirmed") && (
                    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                            <Tag className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                            <span>Option B: Make Your Own Offer</span>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            Have a price in mind? Make an offer. Your proposed fare is subject to driver approval.
                          </p>
                        </div>
                      </div>

                      {!showMakeOffer ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMakeOffer(true);
                            setOfferError(null);
                            if (!proposedFareInput) {
                              const suggested = Math.max(
                                negotiationBounds.minAllowedOffer,
                                Math.round(standardFareCalc.standardFare * 0.9)
                              );
                              setProposedFareInput(
                                suggested < standardFareCalc.standardFare ? String(suggested) : ""
                              );
                            }
                          }}
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider gold-button-outline flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          <span>Make Your Own Offer</span>
                        </button>
                      ) : (
                        <form onSubmit={handleSubmitOffer} className="space-y-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-gold)] mb-1">
                              Your Proposed Ride Fare (CAD)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--accent-gold)]">
                                $
                              </span>
                              <input
                                type="number"
                                step="0.50"
                                min={negotiationBounds.minAllowedOffer}
                                max={Math.max(negotiationBounds.minAllowedOffer, standardFareCalc.standardFare - 0.5)}
                                required
                                value={proposedFareInput}
                                onChange={(e) => setProposedFareInput(e.target.value)}
                                placeholder={`Min ${negotiationBounds.minAllowedOffer.toFixed(2)} CAD`}
                                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-7 pr-14 py-2 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[var(--text-secondary)]">
                                CAD
                              </span>
                            </div>
                            <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                              Permitted range: ${negotiationBounds.minAllowedOffer.toFixed(2)} – $
                              {Math.max(negotiationBounds.minAllowedOffer, standardFareCalc.standardFare - 1).toFixed(2)} CAD (+ 13% HST &amp; applicable charges). Valid for {pricingConfig.offerExpirationMinutes} mins.
                            </p>
                          </div>

                          {/* Quick Passenger Details for Offer Notification */}
                          <div className="grid grid-cols-1 gap-2">
                            <input
                              type="text"
                              required
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              placeholder="Full Name *"
                              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="email"
                                required
                                value={customerEmail}
                                onChange={(e) => setCustomerEmail(e.target.value)}
                                placeholder="Email Address *"
                                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                              />
                              <input
                                type="tel"
                                required
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="Phone Number *"
                                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                              />
                            </div>
                          </div>

                          {offerError && (
                            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-500">
                              {offerError}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={offerSubmitting}
                              className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider gold-button cursor-pointer disabled:opacity-50"
                            >
                              {offerSubmitting ? "Submitting..." : "Submit Offer"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowMakeOffer(false);
                                setOfferError(null);
                              }}
                              className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                          <p className="text-[10px] text-[var(--text-secondary)] text-center">
                            Submitting an offer does not confirm a booking or charge you.
                          </p>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: PASSENGER INFORMATION */}
        {step === 2 && (
          <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-10 shadow-[var(--shadow-luxury)] max-w-2xl mx-auto transition-colors duration-300">
            {/* Top Banner: Direct Guest & Verified Passenger Info */}
            {user && isVerified ? (
              <div className="mb-6 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <span className="font-bold text-[var(--text-primary)]">Verified Passenger Account: </span>
                    <span className="text-[var(--accent-gold)]">{user?.email}</span>
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  Verified
                </span>
              </div>
            ) : (
              <div className="mb-6 p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-gold)] flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    Direct Executive Reservation
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    No account registration required. Your trip request is directly submitted to executive dispatch.
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Passenger & Contact Details
              </h3>
              <span className="text-xs text-[var(--text-secondary)] hidden sm:inline-block">
                Vehicle: <strong className="text-[var(--accent-gold)]">{vehicle}</strong>
              </span>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="booking-customer-name" className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                    Your Name *
                  </label>
                  <input
                    id="booking-customer-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (step2Errors.name) setStep2Errors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="Your full name"
                    className="w-full min-h-[48px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none transition-colors"
                  />
                  {step2Errors.name && (
                    <p role="alert" className="text-xs text-rose-400 mt-1">{step2Errors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="booking-customer-phone" className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                    Mobile / WhatsApp Number *
                  </label>
                  <input
                    id="booking-customer-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (step2Errors.phone) setStep2Errors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="+1 (437) 555-0192"
                    className="w-full min-h-[48px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none transition-colors"
                  />
                  {step2Errors.phone && (
                    <p role="alert" className="text-xs text-rose-400 mt-1">{step2Errors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="booking-customer-email" className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                  Email *
                </label>
                <input
                  id="booking-customer-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    if (step2Errors.email) setStep2Errors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="name@email.com"
                  className="w-full min-h-[48px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none transition-colors"
                />
                {step2Errors.email && (
                  <p role="alert" className="text-xs text-rose-400 mt-1">{step2Errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="booking-flight-number" className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                  Inbound Flight Number (Optional for Airport Transfers)
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-3.5 text-[var(--accent-gold)]">
                    <Plane className="w-4 h-4" />
                  </div>
                  <input
                    id="booking-flight-number"
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="e.g. AC870 or WS432"
                    className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 rounded-xl pl-10 pr-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none uppercase transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="booking-special-requests" className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
                  Special Chauffeur Instructions / Luggage Notes
                </label>
                <textarea
                  id="booking-special-requests"
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="e.g. Meet inside arrivals hall with name board, child booster seat, quiet ride..."
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 rounded-xl p-3 text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none resize-none transition-colors"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  ← Back to Quote
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const errs: { name?: string; phone?: string; email?: string } = {};
                    const nameErr = validateCustomerName(customerName);
                    const phoneErr = validateMobileNumber(customerPhone);
                    const emailErr = validateCustomerEmail(customerEmail);
                    if (nameErr) errs.name = nameErr;
                    if (phoneErr) errs.phone = phoneErr;
                    if (emailErr) errs.email = emailErr;
                    if (errs.name || errs.phone || errs.email) {
                      setStep2Errors(errs);
                      return;
                    }
                    setStep2Errors({});
                    setStep(3);
                  }}
                  className="min-h-[48px] px-7 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider gold-button flex items-center justify-center gap-2 shadow-xl shadow-[var(--accent-gold)]/25 cursor-pointer"
                >
                  <span>Review Fare &amp; Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FARE REVIEW & PAYMENT PREFERENCE */}
        {step === 3 && (
          <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-10 shadow-[var(--shadow-luxury)] max-w-2xl mx-auto transition-colors duration-300">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)] mb-6">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  Itemized Fare Review & Policy Acceptance
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Secure reservation tied to verified passenger account
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/30">
                24/7 Dispatch
              </span>
            </div>

            {/* Trip Summary Card */}
            <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] mb-6 text-xs space-y-2.5">
              <div className="flex justify-between items-start pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Selected Vehicle:</span>
                <span className="font-bold text-[var(--text-primary)] text-right flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span>{vehicle}</span>
                </span>
              </div>
              <div className="flex justify-between pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Routing:</span>
                <span className="text-right text-[var(--text-primary)] max-w-[65%] truncate font-medium">
                  {pickup} → {dropoff}
                </span>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Route Option:</span>
                <span className="text-right font-bold text-[var(--accent-gold)]">
                  {effectiveRouteType === "express_407"
                    ? `Option B: 407 Express Route (${activeDisplayDistanceKm} km • ${activeDisplayDurationMin} min${express407Option?.timeSavingsMin ? ` • Saves ~${express407Option.timeSavingsMin} min` : ""})`
                    : `Option A: Standard Route (${tripDistanceKm} km • ${tripDurationMin} min${standardRouteOption?.isVerifiedTollFree ? " • No Tolls" : ""})`}
                </span>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Schedule:</span>
                <span className="text-right text-[var(--text-primary)] font-medium">
                  {date} at {time} (America/Toronto)
                </span>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Passenger:</span>
                <span className="text-right text-[var(--text-primary)] font-medium">
                  {customerName} ({passengers} Pax, {luggage} Bags)
                </span>
              </div>

              {/* Price Breakdown */}
              <div className="pt-1 space-y-1.5">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>
                    {isOfferLocked && activeOffer
                      ? `Agreed Negotiated Fare (${activeOffer.id})`
                      : `Standard ${vehicle} Fare (${tripDistanceKm} km • ${tripDurationMin} min)`}
                  </span>
                  <span>${baseJourneyFare.toFixed(2)} CAD</span>
                </div>
                {fareBreakdown.couponDiscountAmount > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Coupon Discount ({fareBreakdown.couponCode} — Ride Fare Only)</span>
                    <span>-${discountAmount.toFixed(2)} CAD</span>
                  </div>
                )}
                {fareBreakdown.airportFee > 0 && (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Airport Terminal / Staging Fee</span>
                    <span>${fareBreakdown.airportFee.toFixed(2)} CAD</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Ontario HST ({Math.round(pricingConfig.hstRate * 100)}%)</span>
                  <span>${hstTax.toFixed(2)} CAD</span>
                </div>
                {effectiveRouteType === "express_407" && (
                  <div className="flex justify-between text-[var(--accent-gold)] font-semibold">
                    <span>Highway 407 ETR Express Toll (Pass-Through)</span>
                    <span>
                      {fareBreakdown.tollPendingConfirmation || fareBreakdown.expressTollAmount === null
                        ? "Pending Admin Confirmation"
                        : `+$${fareBreakdown.expressTollAmount.toFixed(2)} CAD`}
                    </span>
                  </div>
                )}
                {tipAmount > 0 && (
                  <div className="flex justify-between text-[var(--accent-gold)]">
                    <span>Optional Gratuity ({tipOption === "custom" ? "Custom" : `${tipOption}%`})</span>
                    <span>${tipAmount.toFixed(2)} CAD</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] font-bold text-sm">
                  <span className="text-[var(--text-primary)]">
                    {fareBreakdown.tollPendingConfirmation
                      ? "Estimated Ride Total (407 Toll Pending):"
                      : isOfferLocked
                        ? "Agreed Locked Total Fare:"
                        : "Guaranteed Total Quoted Fare:"}
                  </span>
                  <span className="text-[var(--accent-gold)] text-base">
                    ${finalPayableTotal.toFixed(2)} CAD
                    {fareBreakdown.tollPendingConfirmation ? " + Toll" : ""}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--text-secondary)] pt-1">
                  {fareBreakdown.tollsNotice}
                </div>
              </div>
            </div>

            {/* Pending Toll Confirmation Notice (Section 9: Do NOT collect unconfirmed express fare!) */}
            {fareBreakdown.tollPendingConfirmation ? (
              <div className="mb-6 p-5 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-2 text-xs">
                <div className="font-bold text-amber-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>407 Express Route — Toll Price Pending Confirmation (No Upfront Payment Collected)</span>
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  Because the automatic Highway 407 ETR toll estimate could not be verified for this schedule,{" "}
                  <strong>no payment is collected now</strong>. Submit your reservation request below — our dispatch team will verify the exact official 407 ETR toll and send you a revised final quote for your explicit approval before collecting payment.
                </p>
              </div>
            ) : (
              <>
                {/* Payment Method Selector */}
                <div className="mb-6">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
                    Select Preferred Payment Method
                  </label>
                  <div className="space-y-3">
                    {[
                      {
                        id: "interac",
                        title: "Interac e-Transfer (Email)",
                        desc: "Send Interac e-Transfer directly to royaltwelve.ca@gmail.com",
                        icon: Receipt,
                      },
                      {
                        id: "in-person",
                        title: "Pay In-Person (On Arrival / Pickup)",
                        desc: "Pay directly in person when your chauffeur arrives at pickup",
                        icon: Banknote,
                      },
                    ].map((m) => (
                      <label
                        key={m.id}
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                          paymentMethod === m.id
                            ? "bg-[var(--bg-secondary)] border-[var(--accent-gold)] shadow-md shadow-[var(--accent-gold)]/10"
                            : "bg-[var(--bg-secondary)]/50 border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={m.id}
                          checked={paymentMethod === m.id}
                          onChange={() => setPaymentMethod(m.id as "interac" | "in-person")}
                          className="mt-1 text-[var(--accent-gold)] focus:ring-[var(--accent-gold)]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{m.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{m.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Interac Specific Instructions */}
                {paymentMethod === "interac" && (
                  <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-4 mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">Interac Recipient:</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--accent-gold)] break-all">royaltwelve.ca@gmail.com</span>
                        <button
                          type="button"
                          onClick={copyInteracEmail}
                          className="p-1 rounded bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                          title="Copy email"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {copiedEmail && <span className="text-[10px] text-emerald-500 font-semibold">Copied!</span>}
                      </div>
                    </div>

                    <div className="text-xs text-[var(--text-secondary)] space-y-2">
                      <p>1. Log in to your Canadian online banking or mobile banking app.</p>
                      <p>2. Send Interac e-Transfer of <strong>${finalPayableTotal.toFixed(2)} CAD</strong> to <strong>royaltwelve.ca@gmail.com</strong>.</p>
                      <p>3. Include booking reference <strong>{bookingRef}</strong> in the transfer message memo.</p>
                      <p className="text-[11px] text-[var(--accent-gold)] font-medium">
                        * Note: Payment status will be set to &quot;Pending Verification&quot; and confirmed manually by admin against the company bank account.
                      </p>
                    </div>
                  </div>
                )}

                {/* In-Person Payment Instructions */}
                {paymentMethod === "in-person" && (
                  <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3 mb-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-subtle)]">
                      <Banknote className="w-4 h-4 text-[var(--accent-gold)]" />
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        In-Person Settlement Upon Chauffeur Arrival
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] space-y-1.5">
                      <p>
                        No upfront payment or credit card is required now. Reserve your chauffeur today and pay{" "}
                        <strong className="text-[var(--text-primary)]">${finalPayableTotal.toFixed(2)} CAD</strong> directly
                        in person when you meet your chauffeur at pickup.
                      </p>
                      <p className="text-[11px] text-[var(--accent-gold)] font-medium">
                        * Your reservation will be reviewed and confirmed by Royal 12 Dispatch via phone &amp; email.
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Standardized 24/7 Service & 30% Cancellation Fee / 70% Refund Policy */}
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-amber-500/40 mb-6 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-[var(--text-primary)] leading-relaxed">
                  <strong className="text-amber-500 font-bold block mb-1">
                    24/7 Round-the-Clock Dispatch & Chauffeur Service:
                  </strong>
                  Free cancellation up to 24 hours prior to scheduled pickup. If a ride is cancelled after the 24-hour window (within 24 hours of pickup), a 30% cancellation fee will be deducted and the remaining 70% of the fare will be refunded.
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-2.5 border-t border-[var(--border-subtle)] text-xs text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="rounded text-[var(--accent-gold)] focus:ring-[var(--accent-gold)] mt-0.5"
                />
                <span className="font-medium">
                  I agree to the 24/7 Service Terms & 24-Hour Cancellation Policy: 30% fee if cancelled within 24 hours of pickup; 70% refunded
                </span>
              </label>
            </div>

            {submitError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                {submitError}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleCompleteBooking}
                disabled={!termsAccepted || isSubmitting}
                className="px-8 py-3.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider gold-button disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-[var(--accent-gold)]/25 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <span>Confirm & Submit Reservation</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: RESERVATION SUCCESS CONFIRMATION */}
        {step === 4 && (
          <div className="rounded-3xl bg-[var(--bg-card)] border border-emerald-500/40 p-8 sm:p-12 shadow-[var(--shadow-luxury)] max-w-2xl mx-auto text-center space-y-6 transition-colors duration-300">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-500 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--border-subtle)] mb-2">
                Booking Reference: {bookingRef}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                Reservation Request Confirmed
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2 max-w-md mx-auto">
                Thank you, {customerName}. Your reservation request for a {vehicle}
                has been submitted to Royal 12 Executive Dispatch for round-the-clock staging and chauffeur assignment.
              </p>
            </div>

            {/* Summary card */}
            <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-left text-xs space-y-2.5">
              <div className="flex justify-between pb-2 border-b border-[var(--border-subtle)] font-semibold text-[var(--text-primary)]">
                <span>Pickup:</span>
                <span className="text-right text-[var(--accent-gold)] max-w-[60%] truncate">{pickup}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-[var(--border-subtle)] font-semibold text-[var(--text-primary)]">
                <span>Destination:</span>
                <span className="text-right text-[var(--accent-gold)] max-w-[60%] truncate">{dropoff}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Date & Time:</span>
                <span className="text-[var(--text-primary)]">{date} at {time} (America/Toronto)</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Confirmed Vehicle:</span>
                <span className="text-[var(--text-primary)] font-semibold">{vehicle}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Selected Route:</span>
                <span className="text-[var(--accent-gold)] font-semibold text-right">
                  {effectiveRouteType === "express_407"
                    ? `407 Express Route (${activeDisplayDistanceKm} km • ${activeDisplayDurationMin} min)`
                    : `Standard Route (${tripDistanceKm} km • ${tripDurationMin} min • No Tolls)`}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Standard Ride Fare:</span>
                <span className="text-[var(--text-primary)]">${baseJourneyFare.toFixed(2)} CAD</span>
              </div>
              {effectiveRouteType === "express_407" && (
                <div className="flex justify-between text-[var(--accent-gold)] font-semibold">
                  <span>Highway 407 ETR Toll:</span>
                  <span>
                    {fareBreakdown.tollPendingConfirmation || fareBreakdown.expressTollAmount === null
                      ? "Pending Admin Confirmation"
                      : `+$${fareBreakdown.expressTollAmount.toFixed(2)} CAD`}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Ontario HST ({Math.round(pricingConfig.hstRate * 100)}%):</span>
                <span className="text-[var(--text-primary)]">${hstTax.toFixed(2)} CAD</span>
              </div>
              {tipAmount > 0 && (
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Optional Gratuity:</span>
                  <span className="text-[var(--text-primary)]">${tipAmount.toFixed(2)} CAD</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Verified Passenger:</span>
                <span className="text-[var(--text-primary)]">{customerEmail}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Payment Method:</span>
                <span className="text-[var(--text-primary)] font-medium">
                  {fareBreakdown.tollPendingConfirmation
                    ? "Pending Admin Toll Confirmation (No Upfront Payment)"
                    : paymentMethod === "interac"
                      ? "Interac e-Transfer (royaltwelve.ca@gmail.com)"
                      : "In-Person Payment (Upon Arrival / Pickup)"}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Payment Status:</span>
                <span className="text-amber-500 font-semibold">
                  {fareBreakdown.tollPendingConfirmation
                    ? "Awaiting Admin Toll Confirmation"
                    : paymentMethod === "interac"
                      ? "Pending Interac Verification"
                      : "Pay In-Person on Arrival"}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-[var(--text-primary)]">
                <span>
                  {fareBreakdown.tollPendingConfirmation
                    ? "Quoted Ride Total (+ Pending 407 Toll):"
                    : "Confirmed Total (Server-Locked):"}
                </span>
                <span className="text-[var(--accent-gold)] text-base">
                  ${(confirmedServerTotal ?? finalPayableTotal).toFixed(2)} CAD
                  {fareBreakdown.tollPendingConfirmation ? " + Toll" : ""}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
              A confirmation email &amp; itemized invoice has been dispatched to <strong>{customerEmail}</strong>. Our 24/7 dispatch team will monitor your trip and contact you directly via phone at <strong>{customerPhone}</strong>.
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-full text-xs font-semibold gold-button-outline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save Customer Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setTermsAccepted(false);
                  setConfirmedServerTotal(null);
                  setSelectedRouteType("standard");
                  handleResetOfferForStandard();
                }}
                className="px-6 py-2.5 rounded-full text-xs font-semibold gold-button cursor-pointer"
              >
                Book Another Journey
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
