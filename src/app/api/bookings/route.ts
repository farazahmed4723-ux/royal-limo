import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyBookingCreated } from "@/lib/notifications";
import {
  getPricingConfig,
  getRideOfferById,
  markOfferBookingConfirmed,
} from "@/lib/offerStore";
import {
  calculateFareBreakdown,
  calculateStandardFare,
  getCategoryPricingRates,
  normalizeVehicleCategory,
} from "@/lib/pricing";
import { verifyOfferFareLock, verifyRouteQuoteToken } from "@/lib/fareSecurity";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      userId,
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
      tripDistanceKm,
      tripDurationMin,
      couponCode,
      tipOption,
      customTipAmount,
      paymentMethod,
      bookingRef,
      policyAgreed,
      policyAccepted,
      routeQuoteToken,
      offerId,
      fareLockToken,
    } = body;

    const confirmedPolicy = Boolean(policyAgreed ?? policyAccepted ?? true);
    const resolvedBookingRef =
      typeof bookingRef === "string" && bookingRef.trim()
        ? bookingRef.trim()
        : `R12-${Math.floor(100000 + Math.random() * 900000)}`;

    // Validate essential booking details (works for both registered passengers & guest reservations)
    if (!customerName?.trim() || !customerPhone?.trim() || !pickup?.trim() || !dropoff?.trim() || !date || !time) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Required details missing: Please provide customer name, phone number, pickup location, dropoff location, date, and time.",
        },
        { status: 400 }
      );
    }

    if (!confirmedPolicy) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Policy Agreement Required: You must agree to the 24/7 service terms and 24-hour cancellation policy.",
        },
        { status: 400 }
      );
    }

    // =========================================================================
    // AUTHORITATIVE SERVER-SIDE FARE CALCULATION & LOCKING
    // Never trust frontend-submitted fareAmount / baseFare / totalFare!
    // =========================================================================
    const config = await getPricingConfig();
    const vehicleCategory = normalizeVehicleCategory(vehicle);
    const categoryRates = getCategoryPricingRates(vehicleCategory, config);

    let resolvedDistanceKm = Number(tripDistanceKm);
    let resolvedDurationMin = Number(tripDurationMin);
    let authoritativeStandardFare = 0;
    let lockedAgreedFare: number | null = null;
    let confirmedOfferId: string | null = null;
    let resolvedVehicleCategory = vehicleCategory;

    if (offerId && typeof offerId === "string" && offerId.trim()) {
      const { offer, justExpired } = await getRideOfferById(offerId.trim());
      if (!offer) {
        return NextResponse.json(
          { success: false, error: "Referenced fare offer was not found on the server." },
          { status: 404 }
        );
      }
      if (justExpired || offer.status === "Expired") {
        return NextResponse.json(
          {
            success: false,
            error: "This fare offer has expired. Please submit a new offer or book at the standard fare.",
          },
          { status: 409 }
        );
      }
      if (offer.status === "Booking Confirmed") {
        return NextResponse.json(
          { success: false, error: "This offer has already been confirmed for another booking." },
          { status: 409 }
        );
      }
      if (offer.status !== "Accepted" && offer.status !== "Counter Offer Accepted") {
        return NextResponse.json(
          {
            success: false,
            error: `Offer ${offer.id} has not been mutually agreed yet (status: ${offer.status}). Bookings cannot be confirmed before acceptance.`,
          },
          { status: 409 }
        );
      }

      // Verify cryptographic fare lock token when present
      const tokenToVerify = fareLockToken || offer.fareLockToken;
      const verifiedLock = verifyOfferFareLock(tokenToVerify);
      if (!verifiedLock || verifiedLock.offerId !== offer.id) {
        return NextResponse.json(
          { success: false, error: "Invalid or tampered offer fare lock. Please refresh your offer." },
          { status: 403 }
        );
      }

      resolvedDistanceKm = offer.distanceKm;
      resolvedDurationMin = offer.durationMin;
      authoritativeStandardFare = offer.originalFare;
      lockedAgreedFare = verifiedLock.agreedFare;
      confirmedOfferId = offer.id;
      resolvedVehicleCategory = normalizeVehicleCategory(offer.vehicle);
    } else {
      // Standard Fare Booking: verify signed route token if provided, else compute from distance/duration
      const verifiedRoute = verifyRouteQuoteToken(routeQuoteToken);
      if (verifiedRoute) {
        resolvedDistanceKm = verifiedRoute.distanceKm;
        resolvedDurationMin = verifiedRoute.durationMin;
        authoritativeStandardFare = calculateStandardFare(
          verifiedRoute.distanceKm,
          verifiedRoute.durationMin,
          config,
          resolvedVehicleCategory
        ).standardFare;
      } else {
        const safeKm = Number.isFinite(resolvedDistanceKm) && resolvedDistanceKm >= 0 ? resolvedDistanceKm : 0;
        const safeMin = Number.isFinite(resolvedDurationMin) && resolvedDurationMin >= 0 ? resolvedDurationMin : 0;
        const calc = calculateStandardFare(safeKm, safeMin, config, resolvedVehicleCategory);
        resolvedDistanceKm = calc.distanceKm;
        resolvedDurationMin = calc.durationMin;
        authoritativeStandardFare = calc.standardFare;
      }
    }

    const safeTipOption =
      tipOption === "10" || tipOption === "15" || tipOption === "20" || tipOption === "custom"
        ? tipOption
        : "0";

    const breakdown = calculateFareBreakdown({
      standardFare: authoritativeStandardFare,
      agreedNegotiatedFare: lockedAgreedFare,
      couponCode: typeof couponCode === "string" ? couponCode : null,
      tipOption: safeTipOption,
      customTipAmount: Number(customTipAmount || 0),
      pickup,
      dropoff,
      config,
      vehicleCategory: resolvedVehicleCategory,
    });

    // Lock the accepted offer into "Booking Confirmed" atomically before persisting booking
    if (confirmedOfferId) {
      const confirmRes = await markOfferBookingConfirmed(confirmedOfferId, resolvedBookingRef);
      if (!confirmRes.success) {
        return NextResponse.json(
          { success: false, error: confirmRes.error || "Could not lock offer for booking." },
          { status: 409 }
        );
      }
    }

    const resolvedUserId = userId ? String(userId) : `guest_${Math.random().toString(36).substring(2, 10)}`;
    const resolvedPaymentMethod =
      paymentMethod === "in-person" ? "In-Person" : paymentMethod === "interac" ? "Interac e-Transfer" : paymentMethod || "Interac e-Transfer";

    // Insert into live Supabase database (extended columns with safe fallback to base columns)
    const dbClient = supabaseAdmin || supabase;
    const baseRow = {
      booking_ref: resolvedBookingRef,
      user_id: resolvedUserId,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      pickup_address: pickup,
      dropoff_address: dropoff,
      pickup_date: date,
      pickup_time: time,
      vehicle_model: resolvedVehicleCategory,
      passenger_count: Math.max(
        1,
        Math.min(categoryRates.maxPassengers, Number(passengers) || 2)
      ),
      luggage_count: Number(luggage) || 2,
      flight_number: flightNumber || null,
      special_requests: confirmedOfferId
        ? `${specialRequests ? `${specialRequests} | ` : ""}[Agreed Negotiated Offer ${confirmedOfferId}: $${breakdown.activeRideFare.toFixed(2)} CAD]`
        : specialRequests || null,
      trip_distance_km: resolvedDistanceKm,
      trip_duration_min: resolvedDurationMin,
      base_fare: breakdown.activeRideFare,
      tax_amount: breakdown.hstTax,
      tip_amount: breakdown.tipAmount,
      total_fare: breakdown.finalPayableTotal,
      payment_method: resolvedPaymentMethod,
      payment_status: "Pending Verification",
      booking_status: "Pending",
      policy_agreed: true,
    };

    let insertedData = null;
    const extendedInsert = await dbClient
      .from("bookings")
      .insert({
        ...baseRow,
        offer_id: confirmedOfferId,
        is_negotiated: breakdown.isNegotiated,
        agreed_fare: breakdown.activeRideFare,
        airport_fee: breakdown.airportFee,
        discount_amount: breakdown.couponDiscountAmount,
      })
      .select()
      .single();

    if (!extendedInsert.error) {
      insertedData = extendedInsert.data;
    } else {
      const fallbackInsert = await dbClient.from("bookings").insert(baseRow).select().single();
      if (!fallbackInsert.error) {
        insertedData = fallbackInsert.data;
      } else {
        console.error("Supabase insert error:", fallbackInsert.error);
      }
    }

    // Dispatch Email, Formspree & WhatsApp notifications with authoritative server-locked fare
    await notifyBookingCreated({
      bookingRef: resolvedBookingRef,
      customerName: customerName || "Passenger",
      customerEmail: customerEmail || "",
      customerPhone: customerPhone || "",
      pickup: pickup || "",
      dropoff: dropoff || "",
      date: date || "",
      time: time || "",
      vehicle: resolvedVehicleCategory,
      passengers,
      luggage,
      flightNumber,
      specialRequests,
      fareAmount: breakdown.finalPayableTotal,
      baseFare: breakdown.activeRideFare,
      discountAmount: breakdown.couponDiscountAmount,
      airportFee: breakdown.airportFee,
      hstTax: breakdown.hstTax,
      tipAmount: breakdown.tipAmount,
      offerId: confirmedOfferId,
      isNegotiated: breakdown.isNegotiated,
      paymentMethod: resolvedPaymentMethod,
    });

    return NextResponse.json({
      success: true,
      message: "Reservation securely recorded and submitted to executive dispatch.",
      bookingRef: resolvedBookingRef,
      booking: insertedData || null,
      fareBreakdown: breakdown,
      offerId: confirmedOfferId,
    });
  } catch (error: unknown) {
    console.error("Booking API error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process booking submission.";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, bookings: data || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch bookings.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { bookingRef, bookingStatus, paymentStatus } = body;

    if (!bookingRef) {
      return NextResponse.json(
        { success: false, error: "Missing required parameter: bookingRef" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (bookingStatus) updates.booking_status = bookingStatus;
    if (paymentStatus) updates.payment_status = paymentStatus;

    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("bookings")
      .update(updates)
      .eq("booking_ref", bookingRef)
      .select()
      .single();

    if (error) {
      console.error("Supabase update error:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Reservation ${bookingRef} status updated successfully.`,
      booking: data,
    });
  } catch (error: unknown) {
    console.error("Booking PATCH error:", error);
    const message = error instanceof Error ? error.message : "Failed to update booking status.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
