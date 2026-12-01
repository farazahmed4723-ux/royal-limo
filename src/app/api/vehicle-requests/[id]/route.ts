import { NextRequest, NextResponse } from "next/server";
import {
  AdminVehicleRequestAction,
  getVehicleRequestById,
  updateVehicleRequest,
  VehicleAvailabilityStatus,
} from "@/lib/vehicleRequestStore";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyBookingCreated, notifyCustomVehicleRequestUpdated } from "@/lib/notifications";
import { roundCurrency } from "@/lib/pricing";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const passcode = req.headers.get("x-admin-passcode");
    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }
    const { id } = await context.params;
    const item = await getVehicleRequestById(id);
    if (!item) {
      return NextResponse.json({ success: false, error: "Vehicle request not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true, request: item });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch vehicle request.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const passcode = req.headers.get("x-admin-passcode");
    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin passcode required." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await req.json();
    const action = body?.action as AdminVehicleRequestAction;
    const availabilityStatus = body?.availabilityStatus as VehicleAvailabilityStatus | undefined;
    const quotedFare = body?.quotedFare !== undefined ? Number(body.quotedFare) : undefined;
    const note = typeof body?.note === "string" ? body.note : undefined;

    if (!action) {
      return NextResponse.json({ success: false, error: "Missing action." }, { status: 400 });
    }

    let generatedBookingRef: string | undefined;
    if (action === "convert_to_booking") {
      generatedBookingRef = `R12-${Math.floor(100000 + Math.random() * 900000)}`;
    }

    const result = await updateVehicleRequest({
      id,
      action,
      availabilityStatus,
      quotedFare,
      note,
      bookingRef: generatedBookingRef,
    });

    if (!result.success || !result.request) {
      return NextResponse.json(
        { success: false, error: result.error || "Could not update vehicle request.", request: result.request || null },
        { status: result.statusCode || 400 }
      );
    }

    const updated = result.request;

    // When converting approved custom request into a confirmed booking, record it in bookings table
    if (action === "convert_to_booking" && updated.bookingRef && updated.quotedFare) {
      const baseFare = roundCurrency(updated.quotedFare);
      const hstTax = roundCurrency(baseFare * 0.13);
      const totalFare = roundCurrency(baseFare + hstTax);

      try {
        const dbClient = supabaseAdmin || supabase;
        await dbClient.from("bookings").insert({
          booking_ref: updated.bookingRef,
          user_id: `custom_req_${updated.id}`,
          customer_name: updated.customerName,
          customer_email: updated.customerEmail,
          customer_phone: updated.customerPhone,
          pickup_address: updated.pickup,
          dropoff_address: updated.dropoff,
          pickup_date: updated.date,
          pickup_time: updated.time,
          vehicle_model: `${updated.preferredVehicle} (Custom Requested Vehicle)`,
          passenger_count: updated.passengers,
          luggage_count: Math.min(updated.passengers, 6),
          special_requests: `[Converted from Custom Vehicle Request ${updated.id}]${updated.additionalRequirements ? ` ${updated.additionalRequirements}` : ""}`,
          base_fare: baseFare,
          tax_amount: hstTax,
          tip_amount: 0,
          total_fare: totalFare,
          payment_method: "Interac e-Transfer / In-Person",
          payment_status: "Pending Verification",
          booking_status: "Confirmed",
          policy_agreed: true,
        });
      } catch (err) {
        console.error("Converted booking DB insert warning:", err);
      }

      await notifyBookingCreated({
        bookingRef: updated.bookingRef,
        customerName: updated.customerName,
        customerEmail: updated.customerEmail,
        customerPhone: updated.customerPhone,
        pickup: updated.pickup,
        dropoff: updated.dropoff,
        date: updated.date,
        time: updated.time,
        vehicle: `${updated.preferredVehicle} (Custom Arranged Vehicle)`,
        passengers: updated.passengers,
        fareAmount: totalFare,
        baseFare,
        hstTax,
        paymentMethod: "Interac e-Transfer / In-Person",
      });
    }

    await notifyCustomVehicleRequestUpdated({
      requestId: updated.id,
      preferredVehicle: updated.preferredVehicle,
      passengers: updated.passengers,
      pickup: updated.pickup,
      dropoff: updated.dropoff,
      date: updated.date,
      time: updated.time,
      customerName: updated.customerName,
      customerPhone: updated.customerPhone,
      customerEmail: updated.customerEmail,
      additionalRequirements: updated.additionalRequirements,
      preferredBudget: updated.preferredBudget,
      availabilityStatus: updated.availabilityStatus,
      quotedFare: updated.quotedFare,
      status: updated.status,
      adminNote: updated.adminNote,
      bookingRef: updated.bookingRef,
    });

    return NextResponse.json({
      success: true,
      message:
        action === "convert_to_booking"
          ? `Converted request ${updated.id} into confirmed booking ${updated.bookingRef}.`
          : `Vehicle request ${updated.id} updated (${updated.status}).`,
      request: updated,
    });
  } catch (error: unknown) {
    console.error("Custom vehicle request PATCH error:", error);
    const message = error instanceof Error ? error.message : "Failed to update custom vehicle request.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
