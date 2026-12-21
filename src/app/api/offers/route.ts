import { NextRequest, NextResponse } from "next/server";
import {
  createRideOffer,
  getPricingConfig,
  getRideOfferById,
  listRideOffers,
} from "@/lib/offerStore";
import { calculateStandardFare, normalizeVehicleCategory } from "@/lib/pricing";
import { isAuthorizedAdminPasscode, verifyRouteQuoteToken } from "@/lib/fareSecurity";
import { notifyOfferStatusChanged, notifyOfferSubmitted } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const offerId = searchParams.get("offerId")?.trim();
    const email = searchParams.get("email")?.trim();
    const adminPasscode = req.headers.get("x-admin-passcode");

    // Public single-offer status lookup by offerId (for customer polling / resume link)
    if (offerId) {
      const { offer, justExpired } = await getRideOfferById(offerId);
      if (!offer) {
        return NextResponse.json({ success: false, error: "Offer not found." }, { status: 404 });
      }
      if (justExpired) {
        await notifyOfferStatusChanged({
          offerId: offer.id,
          customerName: offer.customerName,
          customerEmail: offer.customerEmail,
          customerPhone: offer.customerPhone,
          pickup: offer.pickup,
          dropoff: offer.dropoff,
          date: offer.date,
          time: offer.time,
          vehicle: offer.vehicle,
          distanceKm: offer.distanceKm,
          durationMin: offer.durationMin,
          originalFare: offer.originalFare,
          proposedFare: offer.proposedFare,
          status: offer.status,
          expiresAt: offer.expiresAt,
        });
      }
      return NextResponse.json({ success: true, offer });
    }

    // Customer lookup by email
    if (email && !isAuthorizedAdminPasscode(adminPasscode)) {
      const { offers, newlyExpired } = await listRideOffers({ email });
      for (const exp of newlyExpired) {
        await notifyOfferStatusChanged({
          offerId: exp.id,
          customerName: exp.customerName,
          customerEmail: exp.customerEmail,
          customerPhone: exp.customerPhone,
          pickup: exp.pickup,
          dropoff: exp.dropoff,
          date: exp.date,
          time: exp.time,
          vehicle: exp.vehicle,
          distanceKm: exp.distanceKm,
          durationMin: exp.durationMin,
          originalFare: exp.originalFare,
          proposedFare: exp.proposedFare,
          status: exp.status,
          expiresAt: exp.expiresAt,
        });
      }
      return NextResponse.json({ success: true, offers });
    }

    // Full Ride Offers Dashboard list requires admin authorization
    if (!isAuthorizedAdminPasscode(adminPasscode)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin passcode required to list all ride offers." },
        { status: 401 }
      );
    }

    const { offers, newlyExpired } = await listRideOffers();
    for (const exp of newlyExpired) {
      await notifyOfferStatusChanged({
        offerId: exp.id,
        customerName: exp.customerName,
        customerEmail: exp.customerEmail,
        customerPhone: exp.customerPhone,
        pickup: exp.pickup,
        dropoff: exp.dropoff,
        date: exp.date,
        time: exp.time,
        vehicle: exp.vehicle,
        distanceKm: exp.distanceKm,
        durationMin: exp.durationMin,
        originalFare: exp.originalFare,
        proposedFare: exp.proposedFare,
        status: exp.status,
        expiresAt: exp.expiresAt,
      });
    }

    return NextResponse.json({ success: true, offers });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch ride offers.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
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
      distanceKm,
      durationMin,
      proposedFare,
      routeQuoteToken,
    } = body;

    if (
      !customerName?.trim() ||
      !customerEmail?.trim() ||
      !customerPhone?.trim() ||
      !pickup?.trim() ||
      !dropoff?.trim() ||
      !date ||
      !time
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please provide your name, email, phone number, pickup, drop-off, date, and time to submit a fare offer.",
        },
        { status: 400 }
      );
    }

    const config = await getPricingConfig();
    if (!config.makeOfferEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: "Make Your Own Offer is currently disabled. Please proceed at the standard fare.",
        },
        { status: 403 }
      );
    }

    // Never trust frontend-submitted originalFare: verify signed route token or recalculate server-side
    const verifiedRoute = verifyRouteQuoteToken(routeQuoteToken);
    let authoritativeDistanceKm = Number(distanceKm);
    let authoritativeDurationMin = Number(durationMin);

    if (verifiedRoute) {
      authoritativeDistanceKm = verifiedRoute.distanceKm;
      authoritativeDurationMin = verifiedRoute.durationMin;
    }

    if (!Number.isFinite(authoritativeDistanceKm) || authoritativeDistanceKm < 0 || !Number.isFinite(authoritativeDurationMin) || authoritativeDurationMin < 0) {
      return NextResponse.json(
        { success: false, error: "Valid trip distance and duration are required before submitting an offer." },
        { status: 400 }
      );
    }

    const vehicleCategory = normalizeVehicleCategory(vehicle);
    const serverCalc = calculateStandardFare(
      authoritativeDistanceKm,
      authoritativeDurationMin,
      config,
      vehicleCategory,
      { pickup, dropoff }
    );

    const created = await createRideOffer(
      {
        customerName,
        customerEmail,
        customerPhone,
        pickup,
        dropoff,
        date,
        time,
        vehicle: vehicle || "Black Chevrolet Suburban Premier",
        passengers: Number(passengers) || 2,
        luggage: Number(luggage) || 2,
        flightNumber: flightNumber || null,
        specialRequests: specialRequests || null,
        distanceKm: serverCalc.distanceKm,
        durationMin: serverCalc.durationMin,
        originalFare: serverCalc.standardFare,
        proposedFare: Number(proposedFare),
      },
      config
    );

    if (!created.success || !created.offer) {
      return NextResponse.json(
        { success: false, error: created.error || "Could not submit fare offer." },
        { status: 400 }
      );
    }

    // Notify authorized driver/admin (and send customer receipt) without confirming or charging booking
    await notifyOfferSubmitted({
      offerId: created.offer.id,
      customerName: created.offer.customerName,
      customerEmail: created.offer.customerEmail,
      customerPhone: created.offer.customerPhone,
      pickup: created.offer.pickup,
      dropoff: created.offer.dropoff,
      date: created.offer.date,
      time: created.offer.time,
      vehicle: created.offer.vehicle,
      distanceKm: created.offer.distanceKm,
      durationMin: created.offer.durationMin,
      originalFare: created.offer.originalFare,
      proposedFare: created.offer.proposedFare,
      status: created.offer.status,
      expiresAt: created.offer.expiresAt,
    });

    return NextResponse.json({
      success: true,
      message: "Your offer has been submitted. You will receive a notification once your offer has been reviewed.",
      offer: created.offer,
    });
  } catch (error: unknown) {
    console.error("Create offer API error:", error);
    const message = error instanceof Error ? error.message : "Failed to submit fare offer.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
