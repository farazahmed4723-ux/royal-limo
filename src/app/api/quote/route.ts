import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyQuoteRequested } from "@/lib/notifications";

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

    if (!pickup || !dropoff) {
      return NextResponse.json(
        {
          success: false,
          error: "Pickup address and drop-off destination are required.",
        },
        { status: 400 }
      );
    }

    const safeName = (name && String(name).trim()) || "Flat-Rate Quote Visitor";
    const safePhone = (phone && String(phone).trim()) || "WhatsApp / Call Follow-Up";
    const safeEmail = (email && String(email).trim()) || "quote-visitor@royaltwelvelimo.com";

    const quoteId = `Q-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const detailedMessage = `
--- NEW FLAT-RATE LIMO QUOTE REQUEST ---
Quote Ref: ${quoteId}
Customer: ${safeName}
Phone: ${safePhone}
Email: ${safeEmail}
Pickup: ${pickup}
Drop-off: ${dropoff}
Date: ${date || "Flexible"}
Time: ${time || "Flexible"}
Passengers: ${passengers || 1}
Luggage: ${luggage || 1}
Vehicle Preference: ${vehicle || "Chevrolet Suburban Premier"}
Flight Number: ${flightNumber || "N/A"}
Service: ${serviceName || "Chauffeur Service"}
Notes: ${notes || "None"}
Destination Owner Email: royaltwelve.ca@gmail.com
Timestamp: ${new Date().toISOString()}
`.trim();

    // Persist lead to Supabase contact_inquiries / leads table
    try {
      const dbClient = supabaseAdmin || supabase;
      if (dbClient) {
        await dbClient.from("contact_inquiries").insert({
          name: safeName,
          email: safeEmail,
          phone: safePhone,
          service_type: serviceName || "Quote Request",
          message: detailedMessage,
          status: "New Lead",
        });
      }
    } catch (dbErr) {
      console.warn("DB insert notice:", dbErr);
    }

    // Send Owner + Customer Email & WhatsApp alerts
    await notifyQuoteRequested({
      quoteId,
      name: safeName,
      phone: safePhone,
      email: safeEmail,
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
    });

    // In production, also forwards to royaltwelve.ca@gmail.com
    console.log(`[DISPATCH LEAD TO royaltwelve.ca@gmail.com]: Quote ${quoteId} for ${safeName} (${safePhone})`);

    return NextResponse.json({
      success: true,
      quoteId,
      message: "We reply fast on WhatsApp. For urgent pickup call (437) 214-9283.",
      replyTime: "We reply fast on WhatsApp. For urgent pickup call (437) 214-9283.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process quote request";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
