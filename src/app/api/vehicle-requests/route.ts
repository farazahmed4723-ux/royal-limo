import { NextRequest, NextResponse } from "next/server";
import {
  createVehicleRequest,
  getVehicleRequestById,
  listVehicleRequests,
} from "@/lib/vehicleRequestStore";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";
import { notifyCustomVehicleRequestSubmitted } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    const adminPasscode = req.headers.get("x-admin-passcode");

    if (id) {
      const item = await getVehicleRequestById(id);
      if (!item) {
        return NextResponse.json({ success: false, error: "Vehicle request not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, request: item });
    }

    if (!isAuthorizedAdminPasscode(adminPasscode)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin passcode required to view custom vehicle requests." },
        { status: 401 }
      );
    }

    const requests = await listVehicleRequests();
    return NextResponse.json({ success: true, requests });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch custom vehicle requests.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      preferredVehicle,
      passengers,
      pickup,
      dropoff,
      date,
      time,
      customerName,
      customerPhone,
      customerEmail,
      additionalRequirements,
      preferredBudget,
    } = body;

    if (
      !preferredVehicle?.trim() ||
      !pickup?.trim() ||
      !dropoff?.trim() ||
      !date?.trim() ||
      !time?.trim() ||
      !customerName?.trim() ||
      !customerPhone?.trim() ||
      !customerEmail?.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please complete all required fields: preferred vehicle, pickup, drop-off, date, time, name, phone, and email.",
        },
        { status: 400 }
      );
    }

    const created = await createVehicleRequest({
      preferredVehicle,
      passengers: Number(passengers) || 1,
      pickup,
      dropoff,
      date,
      time,
      customerName,
      customerPhone,
      customerEmail,
      additionalRequirements: additionalRequirements || null,
      preferredBudget: preferredBudget ? Number(preferredBudget) : null,
    });

    // Notify admin & customer — never auto-confirms a booking or charges payment
    await notifyCustomVehicleRequestSubmitted({
      requestId: created.id,
      preferredVehicle: created.preferredVehicle,
      passengers: created.passengers,
      pickup: created.pickup,
      dropoff: created.dropoff,
      date: created.date,
      time: created.time,
      customerName: created.customerName,
      customerPhone: created.customerPhone,
      customerEmail: created.customerEmail,
      additionalRequirements: created.additionalRequirements,
      preferredBudget: created.preferredBudget,
      availabilityStatus: created.availabilityStatus,
      status: created.status,
    });

    return NextResponse.json({
      success: true,
      message:
        "Thank you for your vehicle request. Our team will check availability and contact you with a personalized quotation.",
      request: created,
    });
  } catch (error: unknown) {
    console.error("Custom vehicle request POST error:", error);
    const message = error instanceof Error ? error.message : "Failed to submit custom vehicle request.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
