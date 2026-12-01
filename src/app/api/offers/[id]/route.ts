import { NextRequest, NextResponse } from "next/server";
import {
  getPricingConfig,
  getRideOfferById,
  OfferTransitionAction,
  transitionRideOffer,
} from "@/lib/offerStore";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";
import { notifyOfferStatusChanged } from "@/lib/notifications";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { offer, justExpired } = await getRideOfferById(id);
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
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load offer.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const action = body?.action as OfferTransitionAction;
    const actorInput = body?.actor as "admin" | "driver" | "customer" | undefined;
    const counterAmount = body?.counterAmount !== undefined ? Number(body.counterAmount) : undefined;
    const note = typeof body?.note === "string" ? body.note : undefined;
    const customerEmail = typeof body?.customerEmail === "string" ? body.customerEmail : undefined;

    if (!action) {
      return NextResponse.json({ success: false, error: "Missing action parameter." }, { status: 400 });
    }

    const adminActions: OfferTransitionAction[] = ["accept", "reject", "counter"];
    let actor: "admin" | "driver" | "customer" = "customer";

    if (adminActions.includes(action)) {
      const passcode = req.headers.get("x-admin-passcode");
      if (!isAuthorizedAdminPasscode(passcode)) {
        return NextResponse.json(
          { success: false, error: "Unauthorized: Valid driver/admin authorization required." },
          { status: 401 }
        );
      }
      actor = actorInput === "driver" ? "driver" : "admin";
    } else {
      actor = "customer";
    }

    const config = await getPricingConfig();
    const result = await transitionRideOffer({
      offerId: id,
      action,
      actor,
      counterAmount,
      note,
      customerEmail,
      config,
    });

    if (!result.success || !result.offer) {
      return NextResponse.json(
        { success: false, error: result.error || "Unable to update offer.", offer: result.offer || null },
        { status: result.statusCode || 400 }
      );
    }

    await notifyOfferStatusChanged({
      offerId: result.offer.id,
      customerName: result.offer.customerName,
      customerEmail: result.offer.customerEmail,
      customerPhone: result.offer.customerPhone,
      pickup: result.offer.pickup,
      dropoff: result.offer.dropoff,
      date: result.offer.date,
      time: result.offer.time,
      vehicle: result.offer.vehicle,
      distanceKm: result.offer.distanceKm,
      durationMin: result.offer.durationMin,
      originalFare: result.offer.originalFare,
      proposedFare: result.offer.proposedFare,
      counterOfferFare: result.offer.counterOfferFare,
      agreedFare: result.offer.agreedFare,
      status: result.offer.status,
      expiresAt: result.offer.expiresAt,
      note: result.offer.reviewNote,
    });

    return NextResponse.json({
      success: true,
      message: `Offer ${result.offer.id} updated to ${result.offer.status}.`,
      offer: result.offer,
    });
  } catch (error: unknown) {
    console.error("Offer PATCH error:", error);
    const message = error instanceof Error ? error.message : "Failed to update ride offer.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
