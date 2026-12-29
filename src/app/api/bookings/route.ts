import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import {
  notifyBookingCreated,
  notifyBookingStatusChanged,
  sendEmailNotification,
} from "@/lib/notifications";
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
  RouteOptionType,
  roundCurrency,
} from "@/lib/pricing";
import {
  isAuthorizedAdminPasscode,
  verifyOfferFareLock,
  verifyRouteQuoteToken,
} from "@/lib/fareSecurity";
import {
  saveTollRouteSettings,
  upsertTollReconciliation,
} from "@/lib/tollSettingsStore";
import {
  validateCustomerEmail,
  validateCustomerName,
  validateMobileNumber,
} from "@/lib/formValidation";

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
      routeType,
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

    const nameErr = validateCustomerName(customerName);
    const phoneErr = validateMobileNumber(customerPhone);
    const emailErr = validateCustomerEmail(customerEmail);

    if (
      nameErr ||
      phoneErr ||
      emailErr ||
      !pickup?.trim() ||
      !dropoff?.trim() ||
      !date ||
      !time
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            nameErr ||
            phoneErr ||
            emailErr ||
            "Required details missing: Please provide pickup location, drop-off location, date, and time.",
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
    // AUTHORITATIVE SERVER-SIDE FARE & TOLL VERIFICATION
    // Never trust frontend-submitted fareAmount / baseFare / tollEstimate / totalFare!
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

    const verifiedRoute = verifyRouteQuoteToken(routeQuoteToken);
    const requestedRouteType: RouteOptionType =
      routeType === "express_407" ? "express_407" : "standard";

    // Extract verified express metadata from the cryptographically signed routeQuoteToken
    let expressDistanceKm: number | null = null;
    let expressDurationMin: number | null = null;
    let timeSavingsMin = 0;
    let verifiedExpressTollCad: number | null = null;
    let tollStatus: "verified" | "no_407_etr" | "pending_confirmation" = "no_407_etr";
    let tollProvider: string | null = null;
    let tollRateVersion: string | null = null;
    let quoteCreatedAt = new Date().toISOString();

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
    } else if (verifiedRoute) {
      resolvedDistanceKm = verifiedRoute.distanceKm;
      resolvedDurationMin = verifiedRoute.durationMin;
      authoritativeStandardFare = calculateStandardFare(
        verifiedRoute.distanceKm,
        verifiedRoute.durationMin,
        config,
        resolvedVehicleCategory,
        { pickup, dropoff }
      ).standardFare;
      quoteCreatedAt = verifiedRoute.quoteCreatedAt || quoteCreatedAt;
    } else {
      const safeKm =
        Number.isFinite(resolvedDistanceKm) && resolvedDistanceKm >= 0 ? resolvedDistanceKm : 0;
      const safeMin =
        Number.isFinite(resolvedDurationMin) && resolvedDurationMin >= 0 ? resolvedDurationMin : 0;
      const calc = calculateStandardFare(safeKm, safeMin, config, resolvedVehicleCategory, {
        pickup,
        dropoff,
      });
      resolvedDistanceKm = calc.distanceKm;
      resolvedDurationMin = calc.durationMin;
      authoritativeStandardFare = calc.standardFare;
    }

    // Resolve authoritative 407 Express Toll strictly from signed routeQuoteToken
    // If customer requested 407 Express without a verified toll token, mark pending confirmation (NEVER $0, NEVER charge unconfirmed)
    let resolvedRouteType: RouteOptionType = requestedRouteType;
    if (requestedRouteType === "express_407") {
      const catToll = verifiedRoute?.expressTollByCategory?.[resolvedVehicleCategory];
      if (verifiedRoute?.hasExpressOption && catToll) {
        expressDistanceKm = verifiedRoute.expressDistanceKm ?? null;
        expressDurationMin = verifiedRoute.expressDurationMin ?? null;
        timeSavingsMin = verifiedRoute.timeSavingsMin ?? 0;
        tollProvider = catToll.provider;
        tollRateVersion = catToll.rateVersion;

        if (catToll.status === "verified" && typeof catToll.estimatedTollCad === "number" && catToll.estimatedTollCad > 0) {
          tollStatus = "verified";
          verifiedExpressTollCad = roundCurrency(catToll.estimatedTollCad);
        } else {
          tollStatus = "pending_confirmation";
          verifiedExpressTollCad = null;
        }
      } else {
        // Express requested without valid verified toll quote -> require manual admin review
        tollStatus = "pending_confirmation";
        verifiedExpressTollCad = null;
        tollProvider = "manual_admin";
      }
    } else {
      resolvedRouteType = "standard";
      tollStatus = "no_407_etr";
      verifiedExpressTollCad = 0;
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
      routeType: resolvedRouteType,
      expressTollAmount: verifiedExpressTollCad,
      tollPendingConfirmation: tollStatus === "pending_confirmation",
    });

    // Lock the accepted offer atomically before persisting booking
    if (confirmedOfferId) {
      const confirmRes = await markOfferBookingConfirmed(confirmedOfferId, resolvedBookingRef);
      if (!confirmRes.success) {
        return NextResponse.json(
          { success: false, error: confirmRes.error || "Could not lock offer for booking." },
          { status: 409 }
        );
      }
    }

    const resolvedUserId = userId
      ? String(userId)
      : `guest_${Math.random().toString(36).substring(2, 10)}`;

    // Enforce Section 9: Do NOT collect an unconfirmed express fare!
    const isPendingTollConfirm =
      resolvedRouteType === "express_407" && breakdown.tollPendingConfirmation;

    const resolvedPaymentMethod = isPendingTollConfirm
      ? "Pending Admin Toll Confirmation (No Upfront Payment)"
      : paymentMethod === "in-person"
        ? "In-Person"
        : paymentMethod === "interac"
          ? "Interac e-Transfer"
          : paymentMethod || "Interac e-Transfer";

    const resolvedPaymentStatus = isPendingTollConfirm
      ? "Pending Toll Confirmation"
      : "Pending Verification";

    const resolvedBookingStatus = isPendingTollConfirm ? "Pending Toll Review" : "Pending";
    const customerApprovalStatus = isPendingTollConfirm
      ? "Pending Toll Confirmation"
      : "Approved";

    const routeTagSummary =
      resolvedRouteType === "express_407"
        ? isPendingTollConfirm
          ? `[407 EXPRESS ROUTE — TOLL PENDING ADMIN CONFIRMATION | Std: ${resolvedDistanceKm}km/${resolvedDurationMin}min]`
          : `[407 EXPRESS ROUTE | Est. Toll: $${Number(breakdown.expressTollAmount || 0).toFixed(2)} CAD (${tollProvider || "verified"}${tollRateVersion ? `/${tollRateVersion}` : ""}) | Exp: ${expressDistanceKm ?? resolvedDistanceKm}km/${expressDurationMin ?? resolvedDurationMin}min | Saves ${timeSavingsMin}min | Std Fare: $${breakdown.activeRideFare.toFixed(2)}]`
        : `[STANDARD ROUTE — NO 407 TOLLS | ${resolvedDistanceKm}km/${resolvedDurationMin}min]`;

    const combinedNotes = [
      specialRequests?.trim() || null,
      confirmedOfferId
        ? `[Agreed Negotiated Offer ${confirmedOfferId}: $${breakdown.activeRideFare.toFixed(2)} CAD]`
        : null,
      routeTagSummary,
    ]
      .filter(Boolean)
      .join(" | ");

    const dbClient = supabaseAdmin || supabase;
    const baseRow = {
      booking_ref: resolvedBookingRef,
      user_id: resolvedUserId,
      customer_name: customerName,
      customer_email: customerEmail?.trim() || "phone-only@royaltwelvelimo.com",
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
      special_requests: combinedNotes || null,
      trip_distance_km:
        resolvedRouteType === "express_407" && expressDistanceKm
          ? expressDistanceKm
          : resolvedDistanceKm,
      trip_duration_min:
        resolvedRouteType === "express_407" && expressDurationMin
          ? expressDurationMin
          : resolvedDurationMin,
      base_fare: breakdown.activeRideFare,
      tax_amount: breakdown.hstTax,
      tip_amount: breakdown.tipAmount,
      total_fare: breakdown.finalPayableTotal,
      payment_method: resolvedPaymentMethod,
      payment_status: resolvedPaymentStatus,
      booking_status: resolvedBookingStatus,
      policy_agreed: true,
    };

    const fullExtendedRow = {
      ...baseRow,
      offer_id: confirmedOfferId,
      is_negotiated: breakdown.isNegotiated,
      agreed_fare: breakdown.activeRideFare,
      airport_fee: breakdown.airportFee,
      discount_amount: breakdown.couponDiscountAmount,
      route_type: resolvedRouteType,
      standard_distance_km: resolvedDistanceKm,
      standard_duration_min: resolvedDurationMin,
      express_distance_km: expressDistanceKm,
      express_duration_min: expressDurationMin,
      estimated_time_savings_min: timeSavingsMin,
      standard_ride_fare: breakdown.standardFare,
      toll_estimate: breakdown.expressTollAmount,
      toll_status: tollStatus,
      toll_provider: tollProvider,
      toll_rate_version: tollRateVersion,
      quote_created_at: quoteCreatedAt,
      customer_approval_status: customerApprovalStatus,
      final_approved_price: isPendingTollConfirm ? null : breakdown.finalPayableTotal,
    };

    let insertedData = null;
    const fullInsert = await dbClient
      .from("bookings")
      .insert(fullExtendedRow)
      .select()
      .single();

    if (!fullInsert.error) {
      insertedData = fullInsert.data;
    } else {
      const legacyExtendedInsert = await dbClient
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

      if (!legacyExtendedInsert.error) {
        insertedData = legacyExtendedInsert.data;
      } else {
        const fallbackInsert = await dbClient
          .from("bookings")
          .insert(baseRow)
          .select()
          .single();
        if (!fallbackInsert.error) {
          insertedData = fallbackInsert.data;
        } else {
          console.error("Supabase insert error:", fallbackInsert.error);
        }
      }
    }

    // Record Express 407 booking into Toll Reconciliation ledger for Admin estimated-vs-actual tracking
    if (resolvedRouteType === "express_407") {
      await upsertTollReconciliation({
        bookingId: resolvedBookingRef,
        customerName: customerName || "Passenger",
        routeSummary: `${pickup} → ${dropoff}`,
        tripDate: `${date} ${time}`,
        estimatedTollCad: breakdown.expressTollAmount ?? 0,
        actualBilledTollCad: null,
        provider: tollProvider || "manual_admin",
        rateVersion: tollRateVersion,
        notes: isPendingTollConfirm
          ? "Pending admin toll verification & customer quote approval."
          : `Auto-logged at booking (${resolvedVehicleCategory}).`,
      }).catch(() => {});
    }

    // Dispatch Email, Formspree & WhatsApp notifications with full route & toll breakdown
    const notificationStatus = await notifyBookingCreated({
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
      routeType: resolvedRouteType,
      standardDistanceKm: resolvedDistanceKm,
      standardDurationMin: resolvedDurationMin,
      expressDistanceKm,
      expressDurationMin,
      timeSavingsMin,
      expressTollAmount: breakdown.expressTollAmount,
      tollPendingConfirmation: isPendingTollConfirm,
      tollProvider,
      tollRateVersion,
    });

    return NextResponse.json({
      success: true,
      message: isPendingTollConfirm
        ? "407 Express booking request submitted for admin toll verification. No upfront payment has been collected."
        : "Reservation securely recorded and submitted to executive dispatch.",
      bookingRef: resolvedBookingRef,
      booking: insertedData || fullExtendedRow,
      fareBreakdown: breakdown,
      offerId: confirmedOfferId,
      notificationStatus,
      routeMetadata: {
        routeType: resolvedRouteType,
        standardDistanceKm: resolvedDistanceKm,
        standardDurationMin: resolvedDurationMin,
        expressDistanceKm,
        expressDurationMin,
        timeSavingsMin,
        tollEstimateCad: breakdown.expressTollAmount,
        tollStatus,
        tollProvider,
        tollRateVersion,
        quoteCreatedAt,
        customerApprovalStatus,
        finalApprovedPrice: isPendingTollConfirm ? null : breakdown.finalPayableTotal,
      },
    });
  } catch (error: unknown) {
    console.error("Booking API error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process booking submission.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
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
    const {
      bookingRef,
      bookingStatus,
      paymentStatus,
      action,
      verifiedTollCad,
      overrideReason,
      passcode,
    } = body;

    if (!bookingRef) {
      return NextResponse.json(
        { success: false, error: "Missing required parameter: bookingRef" },
        { status: 400 }
      );
    }

    const dbClient = supabaseAdmin || supabase;

    // Admin Manual Toll Verification / Revised Quote Workflow (Section 9 & 10)
    // Never silently override an approved customer quote; require reason & notify customer for approval!
    if (action === "approve_manual_toll") {
      if (!isAuthorizedAdminPasscode(passcode)) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
      const tollNum = Number(verifiedTollCad);
      const reasonStr = typeof overrideReason === "string" ? overrideReason.trim() : "";
      if (!Number.isFinite(tollNum) || tollNum < 0) {
        return NextResponse.json(
          { success: false, error: "Valid verified toll amount in CAD is required." },
          { status: 400 }
        );
      }
      if (reasonStr.length < 3) {
        return NextResponse.json(
          { success: false, error: "An audit reason is required for manual toll verification or overrides." },
          { status: 400 }
        );
      }

      const { data: existing, error: fetchErr } = await dbClient
        .from("bookings")
        .select("*")
        .eq("booking_ref", bookingRef)
        .single();

      if (fetchErr || !existing) {
        return NextResponse.json(
          { success: false, error: "Booking not found." },
          { status: 404 }
        );
      }

      const existingBase = Number(existing.base_fare || 0);
      const existingTax = Number(existing.tax_amount || 0);
      const existingTip = Number(existing.tip_amount || 0);
      const roundedToll = roundCurrency(tollNum);
      const revisedTotal = roundCurrency(existingBase + existingTax + roundedToll + existingTip);

      // Update booking — set explicit customer approval required before collecting revised payment!
      const updatePayload: Record<string, unknown> = {
        total_fare: revisedTotal,
        booking_status: "Revised Quote Sent",
        payment_status: "Awaiting Customer Approval",
        special_requests: `${existing.special_requests ? `${existing.special_requests} | ` : ""}[ADMIN VERIFIED 407 TOLL: $${roundedToll.toFixed(2)} CAD • Revised Total: $${revisedTotal.toFixed(2)} CAD • Reason: ${reasonStr}]`,
        updated_at: new Date().toISOString(),
      };

      const extendedUpdate = await dbClient
        .from("bookings")
        .update({
          ...updatePayload,
          toll_estimate: roundedToll,
          toll_status: "verified",
          toll_provider: "manual_admin",
          customer_approval_status: "Revised Quote Sent — Awaiting Customer Approval",
          final_approved_price: revisedTotal,
          toll_override_reason: reasonStr,
        })
        .eq("booking_ref", bookingRef)
        .select()
        .single();

      let updatedRow = extendedUpdate.data;
      if (extendedUpdate.error) {
        const fallbackUpdate = await dbClient
          .from("bookings")
          .update(updatePayload)
          .eq("booking_ref", bookingRef)
          .select()
          .single();
        if (fallbackUpdate.error) {
          return NextResponse.json(
            { success: false, error: fallbackUpdate.error.message },
            { status: 400 }
          );
        }
        updatedRow = fallbackUpdate.data;
      }

      // Log into Toll Settings audit log & reconciliation ledger
      await saveTollRouteSettings(
        {},
        {
          adminIdentifier: "Royal 12 Admin",
          action: `Manual 407 Toll Verified (${bookingRef})`,
          targetId: bookingRef,
          previousValue: String(existing.total_fare),
          newValue: `Toll $${roundedToll.toFixed(2)} CAD -> Revised Total $${revisedTotal.toFixed(2)} CAD`,
          reason: reasonStr,
        }
      ).catch(() => {});

      await upsertTollReconciliation({
        bookingId: bookingRef,
        customerName: existing.customer_name || "Passenger",
        routeSummary: `${existing.pickup_address} → ${existing.dropoff_address}`,
        tripDate: `${existing.pickup_date} ${existing.pickup_time}`,
        estimatedTollCad: roundedToll,
        actualBilledTollCad: null,
        provider: "manual_admin",
        rateVersion: "Admin Verified",
        notes: reasonStr,
      }).catch(() => {});

      // Notify customer with the revised quote for explicit approval prior to payment
      if (existing.customer_email) {
        await sendEmailNotification({
          to: existing.customer_email,
          subject: `Revised 407 Express Quote Ready for Approval — ${bookingRef}`,
          text: `Hello ${existing.customer_name},\n\nDispatch has verified the Highway 407 ETR toll for booking ${bookingRef}:\n- Standard Ride Fare: $${existingBase.toFixed(2)} CAD\n- Ontario HST: $${existingTax.toFixed(2)} CAD\n- Verified 407 ETR Toll: $${roundedToll.toFixed(2)} CAD\n- Revised Total Payable: $${revisedTotal.toFixed(2)} CAD\n\nPlease reply to this email or call +1 (437) 214-9283 to approve this revised quote before any payment is collected.\n\nReason / Note: ${reasonStr}`,
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4af63;border-radius:12px;overflow:hidden;"><div style="background:#060b14;color:#f5a623;padding:20px 24px;"><h2 style="margin:0;">Revised 407 Express Quote — ${bookingRef}</h2></div><div style="padding:20px 24px;font-size:14px;color:#1e293b;"><p>Hello ${existing.customer_name},</p><p>Our dispatch team has verified the Highway 407 ETR toll for your trip. Please review and approve this revised quote prior to payment:</p><ul><li><strong>Standard Ride Fare:</strong> $${existingBase.toFixed(2)} CAD</li><li><strong>Ontario HST:</strong> $${existingTax.toFixed(2)} CAD</li><li><strong>Verified 407 ETR Toll:</strong> $${roundedToll.toFixed(2)} CAD</li><li><strong>Revised Total Payable:</strong> <strong>$${revisedTotal.toFixed(2)} CAD</strong></li></ul><p>Reply to confirm your approval, or call 24/7 dispatch at +1 (437) 214-9283.</p></div></div>`,
        }).catch(() => {});
      }

      return NextResponse.json({
        success: true,
        message: `Verified 407 toll ($${roundedToll.toFixed(2)} CAD) recorded and revised quote sent for customer approval.`,
        booking: updatedRow,
      });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (bookingStatus) updates.booking_status = bookingStatus;
    if (paymentStatus) updates.payment_status = paymentStatus;

    // Allow authenticated admin to edit fare amount / schedule on a booking
    if (body.totalFare !== undefined) {
      const headerPass = req.headers.get("x-admin-passcode") || passcode;
      if (!isAuthorizedAdminPasscode(headerPass)) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
      const parsedFare = Number(body.totalFare);
      if (!Number.isFinite(parsedFare) || parsedFare < 0) {
        return NextResponse.json({ success: false, error: "Invalid total fare amount." }, { status: 400 });
      }
      updates.total_fare = roundCurrency(parsedFare);
    }

    // Check previous status so we only trigger customer approval/decline emails when status changes
    let previousStatus: string | null = null;
    if (bookingStatus) {
      const { data: existingRow } = await dbClient
        .from("bookings")
        .select("booking_status")
        .eq("booking_ref", bookingRef)
        .single();
      previousStatus = existingRow?.booking_status || null;
    }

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

    let customerNotified = false;
    let notificationError: string | undefined;

    if (
      bookingStatus &&
      bookingStatus !== previousStatus &&
      ["Confirmed", "Declined", "Completed"].includes(bookingStatus) &&
      data
    ) {
      const notifyRes = await notifyBookingStatusChanged({
        bookingRef: data.booking_ref || bookingRef,
        bookingStatus,
        customerName: data.customer_name || "Valued Guest",
        customerEmail: data.customer_email,
        customerPhone: data.customer_phone,
        pickup: data.pickup_address || "",
        dropoff: data.dropoff_address || "",
        date: data.pickup_date || "",
        time: data.pickup_time || "",
        vehicle: data.vehicle_model || "Black SUV",
        totalFare: Number(data.total_fare || 0),
        paymentMethod: data.payment_method,
        paymentStatus: data.payment_status,
        flightNumber: data.flight_number,
      });
      customerNotified = notifyRes.customerEmailSent;
      notificationError = notifyRes.customerEmailError;
    }

    return NextResponse.json({
      success: true,
      message: `Booking ${bookingRef} updated successfully.`,
      booking: data,
      customerNotified,
      notificationError,
    });
  } catch (error: unknown) {
    console.error("PATCH bookings error:", error);
    const message = error instanceof Error ? error.message : "Failed to update booking.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const headerPass = req.headers.get("x-admin-passcode") || body?.passcode;
    if (!isAuthorizedAdminPasscode(headerPass)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const dbClient = supabaseAdmin || supabase;

    if (body?.clearAll === true) {
      if (String(body?.confirmText || "").trim().toUpperCase() !== "RESET") {
        return NextResponse.json(
          { success: false, error: "Please type RESET to confirm clearing all bookings." },
          { status: 400 }
        );
      }

      const { error } = await dbClient
        .from("bookings")
        .delete()
        .neq("booking_ref", "__never_matches__");

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: "All reservations cleared. Dashboard starts fresh at $0 CAD.",
      });
    }

    const bookingRef = typeof body?.bookingRef === "string" ? body.bookingRef.trim() : "";
    if (!bookingRef) {
      return NextResponse.json(
        { success: false, error: "Missing bookingRef to delete." },
        { status: 400 }
      );
    }

    const { error } = await dbClient.from("bookings").delete().eq("booking_ref", bookingRef);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Booking ${bookingRef} deleted.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete booking.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
