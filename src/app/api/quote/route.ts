import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyQuoteRequested } from "@/lib/notifications";
import {
  buildTelHref,
  buildWhatsAppHref,
  validateSimpleQuoteForm,
} from "@/lib/formValidation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      email,
      pickup,
      dropoff,
      date,
      time,
      passengers,
      luggage,
      vehicle,
      flightNumber,
      notes,
      serviceName,
    } = body;

    const fieldErrors = validateSimpleQuoteForm({
      name: String(name || ""),
      phone: String(phone || ""),
      email: String(email || ""),
      pickup: String(pickup || ""),
      dropoff: String(dropoff || ""),
      date: String(date || ""),
      time: String(time || ""),
      passengers: String(passengers || ""),
      luggage: String(luggage || ""),
      notes: String(notes || ""),
    });

    if (Object.keys(fieldErrors).length > 0) {
      const firstError =
        fieldErrors.name ||
        fieldErrors.phone ||
        fieldErrors.email ||
        fieldErrors.pickup ||
        fieldErrors.dropoff ||
        fieldErrors.date ||
        fieldErrors.time ||
        fieldErrors.passengers ||
        "Please complete all required fields.";

      return NextResponse.json(
        {
          success: false,
          error: firstError,
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const cleanName = String(name).trim();
    const cleanPhone = String(phone).trim();
    const cleanEmail = String(email).trim();
    const cleanPickup = String(pickup).trim();
    const cleanDropoff = String(dropoff).trim();
    const cleanDate = String(date).trim();
    const cleanTime = String(time).trim();
    const cleanPassengers = String(passengers).trim();
    const cleanLuggage = luggage ? String(luggage).trim() : "Not specified";
    const cleanNotes = notes ? String(notes).trim() : "None";

    const quoteId = `Q-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const callHref = buildTelHref(cleanPhone) || cleanPhone;
    const whatsappHref =
      buildWhatsAppHref(
        cleanPhone,
        `Hello ${cleanName}, this is Royal Twelve Limo regarding your flat-rate quote (${quoteId}) for ${cleanPickup} to ${cleanDropoff}.`
      ) || "";

    const detailedMessage = [
      `CUSTOMER: ${cleanName}`,
      `MOBILE / WHATSAPP: ${cleanPhone}`,
      `CALL: ${callHref}`,
      whatsappHref ? `WHATSAPP: ${whatsappHref}` : null,
      `EMAIL: ${cleanEmail}`,
      `--- FLAT-RATE QUOTE DETAILS (${quoteId}) ---`,
      `Pickup: ${cleanPickup}`,
      `Drop-off: ${cleanDropoff}`,
      `Date: ${cleanDate}`,
      `Time: ${cleanTime}`,
      `Passengers: ${cleanPassengers}`,
      `Luggage: ${cleanLuggage}`,
      `Notes: ${cleanNotes}`,
      flightNumber ? `Flight Number: ${flightNumber}` : null,
      `Vehicle: ${vehicle || "Black SUV"}`,
      `Service: ${serviceName || "Flat-Rate Limo Quote"}`,
      `Timestamp: ${new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join("\n");

    let savedInquiryId: string | null = null;

    // Persist lead to Supabase contact_inquiries table
    try {
      const dbClient = supabaseAdmin || supabase;
      if (dbClient) {
        const { data: inserted } = await dbClient
          .from("contact_inquiries")
          .insert({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            service_type: serviceName || "Flat-Rate Quote Request",
            message: detailedMessage,
            status: "New Lead",
          })
          .select("id")
          .single();

        if (inserted?.id) {
          savedInquiryId = String(inserted.id);
        }
      }
    } catch (dbErr) {
      console.warn("DB insert notice:", dbErr);
    }

    // Send Owner + Customer Email & WhatsApp alerts
    await notifyQuoteRequested({
      quoteId,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      pickup: cleanPickup,
      dropoff: cleanDropoff,
      date: cleanDate,
      time: cleanTime,
      passengers: cleanPassengers,
      luggage: cleanLuggage,
      vehicle: vehicle || "Black SUV",
      flightNumber,
      notes: cleanNotes === "None" ? "" : cleanNotes,
      serviceName: serviceName || "Flat-Rate Limo Quote",
    });

    console.log(`[DISPATCH LEAD TO royaltwelve.ca@gmail.com]: Quote ${quoteId} for ${cleanName} (${cleanPhone} | ${cleanEmail})`);

    return NextResponse.json({
      success: true,
      quoteId,
      inquiryId: savedInquiryId,
      message: "Thank you! We will contact you shortly to confirm your flat rate.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process quote request";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
