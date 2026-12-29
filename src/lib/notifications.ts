import nodemailer from "nodemailer";
import { buildTelHref, buildWhatsAppHref } from "./formValidation";

const DEFAULT_OWNER_WHATSAPP = "+14372149283";
const DEFAULT_OWNER_EMAIL = "royaltwelve.ca@gmail.com";
const ADMIN_PORTAL_URL = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://royaltwelvelimo.com").replace(/\/+$/, "")}/admin`;

export function formatWhatsAppNumber(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;

  const cleaned = trimmed.replace(/^whatsapp:/i, "").replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  if (cleaned.startsWith("+")) {
    return `whatsapp:${cleaned}`;
  }
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length === 10) {
    return `whatsapp:+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `whatsapp:+${digits}`;
  }
  if (digits.length >= 8) {
    return `whatsapp:+${digits}`;
  }
  return null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendWhatsAppMessage(toPhone: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromRaw = (process.env.TWILIO_WHATSAPP_FROM?.trim()) || "+14155238886";

  if (!accountSid || !authToken) {
    return { ok: false, error: "Twilio WhatsApp credentials not fully configured." };
  }

  const to = formatWhatsAppNumber(toPhone);
  const from = formatWhatsAppNumber(fromRaw);
  if (!to || !from) {
    return { ok: false, error: "Invalid WhatsApp phone number format." };
  }

  try {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
    const params = new URLSearchParams({
      From: from,
      To: to,
      Body: body,
    });

    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Twilio WhatsApp API error:", response.status, errText);
      return { ok: false, error: `Twilio HTTP ${response.status}` };
    }

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Twilio request failed";
    console.error("Twilio WhatsApp exception:", msg);
    return { ok: false, error: msg };
  }
}

export async function sendEmailNotification(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const gmailUser = (process.env.GMAIL_USER || DEFAULT_OWNER_EMAIL).trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = (process.env.RESEND_FROM_EMAIL || "Royal Twelve Limo <onboarding@resend.dev>").trim();

  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.sendMail({
        from: `"Royal Twelve Limo" <${gmailUser}>`,
        to: options.to,
        replyTo: options.replyTo,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });

      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gmail SMTP failed";
      console.error("Gmail SMTP error:", msg);
      return { ok: false, error: msg };
    }
  }

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [options.to],
          reply_to: options.replyTo,
          subject: options.subject,
          text: options.text,
          html: options.html,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error("Resend API error:", res.status, errText);
        return { ok: false, error: `Resend HTTP ${res.status}` };
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Resend request failed";
      console.error("Resend exception:", msg);
      return { ok: false, error: msg };
    }
  }

  return { ok: false, error: "Email credentials (GMAIL_APP_PASSWORD or RESEND_API_KEY) not configured." };
}

// Formspree guaranteed delivery (works without Gmail App Password)
export const FORMSPREE_ENDPOINT = "https://formspree.io/f/myewalgy";

export async function sendFormspree(formData: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://royaltwelvelimo.com").replace(/\/+$/, "");
  const normalizedPayload: Record<string, string> = {
    ...formData,
    name: formData.name || formData.customerName || "Royal 12 Customer",
    email: formData.email || formData.customerEmail || DEFAULT_OWNER_EMAIL,
    _replyto: formData._replyto || formData.email || formData.customerEmail || DEFAULT_OWNER_EMAIL,
  };

  try {
    const res = await fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: siteUrl,
        Referer: `${siteUrl}/`,
      },
      body: JSON.stringify(normalizedPayload),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Formspree error:", res.status, errText);
      return { ok: false, error: `Formspree HTTP ${res.status}` };
    }

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Formspree request failed";
    console.error("Formspree exception:", msg);
    return { ok: false, error: msg };
  }
}

export interface BookingNotificationPayload {
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  passengers?: number;
  luggage?: number;
  flightNumber?: string | null;
  specialRequests?: string | null;
  fareAmount: number;
  baseFare?: number;
  discountAmount?: number;
  airportFee?: number;
  hstTax?: number;
  tipAmount?: number;
  offerId?: string | null;
  isNegotiated?: boolean;
  paymentMethod: string;
  // Smart 407 Express Route & Toll Metadata
  routeType?: "standard" | "express_407";
  standardDistanceKm?: number;
  standardDurationMin?: number;
  expressDistanceKm?: number | null;
  expressDurationMin?: number | null;
  timeSavingsMin?: number;
  expressTollAmount?: number | null;
  tollPendingConfirmation?: boolean;
  tollProvider?: string | null;
  tollRateVersion?: string | null;
}

export async function notifyBookingCreated(data: BookingNotificationPayload) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const isExpress = data.routeType === "express_407";
  const isPendingToll = Boolean(isExpress && data.tollPendingConfirmation);
  const formattedFare = isPendingToll
    ? `$${Number(data.fareAmount || 0).toFixed(2)} CAD + 407 ETR Toll (Pending Admin Confirmation)`
    : `$${Number(data.fareAmount || 0).toFixed(2)} CAD`;

  const routeDisplayLabel = isExpress
    ? isPendingToll
      ? "407 Express Route — Toll price pending confirmation"
      : `407 Express Route (Saves ~${data.timeSavingsMin || 0} min • Est. Toll $${Number(data.expressTollAmount || 0).toFixed(2)} CAD)`
    : "Standard Route (No Highway 407 ETR Tolls)";

  const driverItineraryNote = isExpress
    ? `DRIVER ITINERARY: Customer explicitly selected Highway 407 ETR Express Route (${data.expressDistanceKm ?? data.standardDistanceKm ?? ""} km, ~${data.expressDurationMin ?? data.standardDurationMin ?? ""} min).`
    : `DRIVER ITINERARY: Standard toll-free route (${data.standardDistanceKm ?? ""} km, ~${data.standardDurationMin ?? ""} min). Do NOT take Highway 407 ETR without customer approval.`;

  const ownerWaText = [
    `🚘 *NEW ROYAL 12 BOOKING: ${data.bookingRef}*`,
    `Passenger: ${data.customerName}`,
    `Phone: ${data.customerPhone}`,
    `Email: ${data.customerEmail}`,
    `Pickup: ${data.pickup}`,
    `Drop-off: ${data.dropoff}`,
    `Schedule: ${data.date} at ${data.time}`,
    `Vehicle: ${data.vehicle}`,
    `Route Option: ${routeDisplayLabel}`,
    `Passengers: ${data.passengers ?? 1} | Luggage: ${data.luggage ?? 1}`,
    data.flightNumber ? `Flight: ${data.flightNumber}` : null,
    `Total Quoted: ${formattedFare} (${data.paymentMethod})`,
    driverItineraryNote,
    data.specialRequests ? `Notes: ${data.specialRequests}` : null,
    ``,
    `🔔 OPEN ADMIN PORTAL: ${ADMIN_PORTAL_URL}`,
  ]
    .filter((v) => v !== null)
    .join("\n");

  const customerWaText = [
    `Hello ${data.customerName}, thank you for booking with *Royal Twelve Limo*!`,
    ``,
    `✅ *Booking Reference:* ${data.bookingRef}`,
    `📍 *Pickup:* ${data.pickup}`,
    `🏁 *Drop-off:* ${data.dropoff}`,
    `🗓 *Schedule:* ${data.date} at ${data.time}`,
    `🚘 *Vehicle:* ${data.vehicle}`,
    `🛣 *Selected Route:* ${routeDisplayLabel}`,
    `💳 *Quoted Total:* ${formattedFare} (${data.paymentMethod})`,
    ``,
    isPendingToll
      ? `Our dispatch team will verify the Highway 407 ETR toll and send you the revised final quote for your approval before collecting payment.`
      : `Our dispatch team is reviewing your reservation and will assign your executive chauffeur shortly. For 24/7 assistance, call +1 (437) 214-9283.`,
  ].join("\n");

  const detailsRows = [
    ["Booking Reference", data.bookingRef],
    ["Customer", `${data.customerName} (${data.customerPhone})`],
    ["Customer Email", data.customerEmail],
    ["Pickup", data.pickup],
    ["Drop-off", data.dropoff],
    ["Date & Time", `${data.date} at ${data.time} (America/Toronto)`],
    ["Vehicle", data.vehicle],
    ["Selected Route", routeDisplayLabel],
    ["Driver Itinerary", driverItineraryNote],
    ["Passengers / Luggage", `${data.passengers ?? 1} Pax / ${data.luggage ?? 1} Bags`],
    ["Flight Number", data.flightNumber || "N/A"],
    ["Payment Method", data.paymentMethod],
    ...(data.isNegotiated && data.offerId
      ? [["Fare Type", `Agreed Negotiated Fare (Offer ${data.offerId})`]]
      : [["Fare Type", `Standard ${data.vehicle} Fare`]]),
    ...(typeof data.baseFare === "number" ? [["Standard Ride Fare", `$${data.baseFare.toFixed(2)} CAD`]] : []),
    ...(isExpress
      ? [
          [
            "Highway 407 ETR Toll",
            isPendingToll
              ? "Pending Confirmation (Admin Verification Required)"
              : `$${Number(data.expressTollAmount || 0).toFixed(2)} CAD (${data.tollProvider || "Verified"}${data.tollRateVersion ? ` • ${data.tollRateVersion}` : ""})`,
          ],
        ]
      : []),
    ...(typeof data.discountAmount === "number" && data.discountAmount > 0
      ? [["Coupon Discount", `-$${data.discountAmount.toFixed(2)} CAD`]]
      : []),
    ...(typeof data.airportFee === "number" && data.airportFee > 0
      ? [["Airport / Regulatory Fee", `$${data.airportFee.toFixed(2)} CAD`]]
      : []),
    ...(typeof data.hstTax === "number" ? [["Ontario HST (13%)", `$${data.hstTax.toFixed(2)} CAD`]] : []),
    ...(typeof data.tipAmount === "number" && data.tipAmount > 0
      ? [["Optional Gratuity", `$${data.tipAmount.toFixed(2)} CAD`]]
      : []),
    ["Total Payable (Locked)", formattedFare],
    ["Special Requests", data.specialRequests || "None"],
  ];

  const htmlTable = detailsRows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(String(v))}</td></tr>`
    )
    .join("");

  const ownerEmailHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4af63;border-radius:12px;overflow:hidden;">
      <div style="background:#060b14;color:#f5a623;padding:20px 24px;">
        <h2 style="margin:0;font-size:20px;">New Reservation Alert — ${escapeHtml(data.bookingRef)}</h2>
        <p style="margin:4px 0 0;color:#cbd5e1;font-size:13px;">Royal Twelve Limo • Executive Dispatch</p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">${htmlTable}</table>
      <div style="padding:18px 24px;background:#060b14;text-align:center;">
        <a href="${ADMIN_PORTAL_URL}" style="display:inline-block;background:#d4af63;color:#060b14;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:9999px;font-size:13px;">Open Admin Dispatch Portal →</a>
      </div>
    </div>
  `;

  const customerEmailHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4af63;border-radius:12px;overflow:hidden;">
      <div style="background:#060b14;color:#f5a623;padding:20px 24px;">
        <h2 style="margin:0;font-size:20px;">Reservation Received — ${escapeHtml(data.bookingRef)}</h2>
        <p style="margin:4px 0 0;color:#cbd5e1;font-size:13px;">Thank you for choosing Royal Twelve Limo</p>
      </div>
      <div style="padding:20px 24px 10px;font-size:14px;color:#1e293b;">
        <p>Dear ${escapeHtml(data.customerName)},</p>
        <p>We have received your reservation request. Our 24/7 dispatch team is reviewing your trip and will confirm chauffeur assignment shortly.</p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">${htmlTable}</table>
      <div style="padding:16px 24px;background:#f8fafc;font-size:12px;color:#475569;">
        24/7 Direct Dispatch: +1 (437) 214-9283 • royaltwelve.ca@gmail.com
      </div>
    </div>
  `;

  // Note: Formspree is dispatched directly from the customer's browser (real residential IP)
  // with clean standard fields so Formspree's spam filter never quarantines AWS/Vercel server IPs.
  const ownerEmailPromise = sendEmailNotification({
    to: ownerEmail,
    replyTo: data.customerEmail,
    subject: `New Limo Booking ${data.bookingRef} — ${data.customerName} (${formattedFare})`,
    text: ownerWaText,
    html: ownerEmailHtml,
  });

  const tasks: Promise<unknown>[] = [
    sendWhatsAppMessage(ownerWhatsapp, ownerWaText),
    ownerEmailPromise,
  ];

  if (data.customerPhone) {
    tasks.push(sendWhatsAppMessage(data.customerPhone, customerWaText));
  }
  if (data.customerEmail) {
    tasks.push(
      sendEmailNotification({
        to: data.customerEmail,
        replyTo: ownerEmail,
        subject: `Royal Twelve Limo Reservation Confirmation (${data.bookingRef})`,
        text: customerWaText,
        html: customerEmailHtml,
      })
    );
  }

  await Promise.allSettled(tasks);
  const emailRes = await ownerEmailPromise.catch(() => ({ ok: false }));

  return {
    formspreeDelivered: false,
    ownerEmailDelivered: Boolean(emailRes?.ok),
  };
}

export async function notifyQuoteRequested(data: {
  quoteId: string;
  name: string;
  phone: string;
  email: string;
  pickup: string;
  dropoff: string;
  date?: string;
  time?: string;
  passengers?: string | number;
  luggage?: string | number;
  vehicle?: string;
  flightNumber?: string;
  notes?: string;
  serviceName?: string;
}) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const callHref = buildTelHref(data.phone) || `tel:${data.phone}`;
  const waHref =
    buildWhatsAppHref(
      data.phone,
      `Hello ${data.name}, this is Royal Twelve Limo regarding your flat-rate quote (${data.quoteId}) from ${data.pickup} to ${data.dropoff}.`
    ) || `https://wa.me/${data.phone.replace(/\D/g, "")}`;

  const ownerWaText = [
    `📋 *NEW FLAT-RATE QUOTE: ${data.quoteId}*`,
    `👤 *Name:* ${data.name}`,
    `📞 *Mobile:* ${data.phone}`,
    `💬 *WhatsApp Customer:* ${waHref}`,
    `✉️ *Email:* ${data.email}`,
    `--- TRIP DETAILS ---`,
    `📍 *Pickup:* ${data.pickup}`,
    `🏁 *Drop-off:* ${data.dropoff}`,
    `🗓 *Date/Time:* ${data.date || "Not specified"} at ${data.time || "Not specified"}`,
    `👥 *Passengers:* ${data.passengers || 1} | *Luggage:* ${data.luggage || "Optional"}`,
    data.flightNumber ? `✈️ *Flight:* ${data.flightNumber}` : null,
    data.notes ? `📝 *Notes:* ${data.notes}` : null,
    `🚘 *Vehicle:* ${data.vehicle || "Black SUV"} (${data.serviceName || "Flat-Rate Quote"})`,
    `🔔 OPEN ADMIN PORTAL: ${ADMIN_PORTAL_URL}`,
  ]
    .filter(Boolean)
    .join("\n");

  const ownerEmailHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4af63;border-radius:14px;overflow:hidden;background:#ffffff;">
      <div style="background:#060b14;color:#f5a623;padding:20px 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#cbd5e1;">New Flat-Rate Quote • ${escapeHtml(data.quoteId)}</div>
        <h2 style="margin:6px 0 4px;font-size:22px;color:#ffffff;">${escapeHtml(data.name)}</h2>
        <div style="font-size:15px;font-weight:700;color:#f5a623;margin-bottom:4px;">Mobile: ${escapeHtml(data.phone)}</div>
        <div style="font-size:13px;color:#e2e8f0;margin-bottom:14px;">Email: <a href="mailto:${escapeHtml(data.email)}" style="color:#f5a623;text-decoration:none;">${escapeHtml(data.email)}</a></div>
        <div>
          <a href="${escapeHtml(callHref)}" style="display:inline-block;background:#f5a623;color:#060b14;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:9999px;font-size:13px;margin-right:8px;">Call ${escapeHtml(data.phone)}</a>
          <a href="${escapeHtml(waHref)}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:9999px;font-size:13px;">WhatsApp Customer</a>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;width:36%;">Pickup Location</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(data.pickup)}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Drop-off Location</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(data.dropoff)}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Date &amp; Time</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(data.date || "")} at ${escapeHtml(data.time || "")}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Passengers</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(String(data.passengers || 1))}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Luggage</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(String(data.luggage || "Optional (not specified)"))}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Notes</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(data.notes || "None")}</td></tr>
        <tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#334155;">Service / Vehicle</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(data.serviceName || "Flat-Rate Quote")} • ${escapeHtml(data.vehicle || "Black SUV")}</td></tr>
      </table>
      <div style="padding:16px 24px;background:#f8fafc;text-align:center;">
        <a href="${ADMIN_PORTAL_URL}" style="display:inline-block;background:#060b14;color:#f5a623;font-weight:700;text-decoration:none;padding:10px 22px;border-radius:9999px;font-size:13px;">Open Admin Portal →</a>
      </div>
    </div>
  `;

  const customerWaText = [
    `Hello ${data.name}, thank you for contacting *Royal Twelve Limo*!`,
    `We received your flat-rate quote request (*${data.quoteId}*): ${data.pickup} → ${data.dropoff} on ${data.date || ""} at ${data.time || ""}.`,
    `We will contact you shortly to confirm your flat rate. Urgent pickup? Call or WhatsApp (437) 214-9283.`,
  ].join("\n");

  return Promise.allSettled([
    sendWhatsAppMessage(ownerWhatsapp, ownerWaText),
    sendWhatsAppMessage(data.phone, customerWaText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.email,
      subject: `New Quote ${data.quoteId} — ${data.name} (${data.phone})`,
      text: ownerWaText,
      html: ownerEmailHtml,
    }),
    sendEmailNotification({
      to: data.email,
      replyTo: ownerEmail,
      subject: `Royal Twelve Limo Quote Request Received (${data.quoteId})`,
      text: customerWaText,
      html: `<p style="font-family:Arial,sans-serif;line-height:1.6;">${escapeHtml(customerWaText).replace(/\n/g, "<br/>")}</p>`,
    }),
  ]);
}

export async function notifyContactInquiry(data: {
  name: string;
  email: string;
  phone?: string | null;
  serviceType?: string;
  message: string;
}) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const callHref = buildTelHref(data.phone) || (data.phone ? `tel:${data.phone}` : null);
  const waHref = buildWhatsAppHref(
    data.phone,
    `Hello ${data.name}, this is Royal Twelve Limo following up on your inquiry.`
  );

  const ownerText = [
    `✉️ *NEW WEBSITE INQUIRY*`,
    `👤 *Name:* ${data.name}`,
    `📞 *Mobile:* ${data.phone || "Not provided"}`,
    waHref ? `💬 *WhatsApp Customer:* ${waHref}` : null,
    `✉️ *Email:* ${data.email}`,
    `Service: ${data.serviceType || "General Inquiry"}`,
    `Message: ${data.message}`,
    ``,
    `🔔 OPEN ADMIN PORTAL: ${ADMIN_PORTAL_URL}`,
  ]
    .filter(Boolean)
    .join("\n");

  const ownerHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4af63;border-radius:14px;overflow:hidden;background:#ffffff;">
      <div style="background:#060b14;color:#f5a623;padding:20px 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#cbd5e1;">${escapeHtml(data.serviceType || "Website Inquiry")}</div>
        <h2 style="margin:6px 0 4px;font-size:22px;color:#ffffff;">${escapeHtml(data.name)}</h2>
        ${data.phone ? `<div style="font-size:15px;font-weight:700;color:#f5a623;margin-bottom:4px;">Mobile: ${escapeHtml(data.phone)}</div>` : ""}
        <div style="font-size:13px;color:#e2e8f0;margin-bottom:14px;">Email: <a href="mailto:${escapeHtml(data.email)}" style="color:#f5a623;text-decoration:none;">${escapeHtml(data.email)}</a></div>
        <div>
          ${callHref ? `<a href="${escapeHtml(callHref)}" style="display:inline-block;background:#f5a623;color:#060b14;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:9999px;font-size:13px;margin-right:8px;">Call ${escapeHtml(data.phone || "")}</a>` : ""}
          ${waHref ? `<a href="${escapeHtml(waHref)}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:9999px;font-size:13px;">WhatsApp Customer</a>` : ""}
        </div>
      </div>
      <div style="padding:20px 24px;font-size:14px;color:#0f172a;white-space:pre-wrap;line-height:1.6;">${escapeHtml(data.message)}</div>
      <div style="padding:16px 24px;background:#f8fafc;text-align:center;">
        <a href="${ADMIN_PORTAL_URL}" style="display:inline-block;background:#060b14;color:#f5a623;font-weight:700;text-decoration:none;padding:10px 22px;border-radius:9999px;font-size:13px;">Open Admin Portal →</a>
      </div>
    </div>
  `;

  return Promise.allSettled([
    sendWhatsAppMessage(ownerWhatsapp, ownerText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.email,
      subject: `New Inquiry from ${data.name}${data.phone ? ` (${data.phone})` : ""} — Royal Twelve Limo`,
      text: ownerText,
      html: ownerHtml,
    }),
  ]);
}


export interface OfferNotificationData {
  offerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  distanceKm: number;
  durationMin: number;
  originalFare: number;
  proposedFare: number;
  counterOfferFare?: number | null;
  agreedFare?: number | null;
  status: string;
  expiresAt: string;
  note?: string | null;
}

export async function notifyOfferSubmitted(data: OfferNotificationData) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://royaltwelvelimo.com").replace(/\/$/, "");
  const diff = data.proposedFare - data.originalFare;
  const diffLabel = `${diff >= 0 ? "+" : "-"}$${Math.abs(diff).toFixed(2)} CAD`;

  const ownerText = [
    `💼 *NEW RIDE FARE OFFER: ${data.offerId}*`,
    `Passenger: ${data.customerName} (${data.customerPhone})`,
    `Email: ${data.customerEmail}`,
    `Route: ${data.pickup} → ${data.dropoff}`,
    `Schedule: ${data.date} at ${data.time} (${data.distanceKm} km / ${data.durationMin} min)`,
    `Vehicle: ${data.vehicle}`,
    `Standard Fare: $${data.originalFare.toFixed(2)} CAD`,
    `Customer Offer: $${data.proposedFare.toFixed(2)} CAD (${diffLabel})`,
    `Expires At: ${new Date(data.expiresAt).toLocaleString("en-CA", { timeZone: "America/Toronto" })} EST`,
    `Review in Admin Portal: ${siteUrl}/admin`,
  ].join("\n");

  const customerText = [
    `Hello ${data.customerName},`,
    `Your fare offer (${data.offerId}) of $${data.proposedFare.toFixed(2)} CAD for ${data.pickup} → ${data.dropoff} on ${data.date} at ${data.time} has been submitted.`,
    `You will receive a notification once your offer has been reviewed by Royal Twelve Limo dispatch.`,
    `Track your offer status: ${siteUrl}/?offerId=${encodeURIComponent(data.offerId)}#booking-quote-engine`,
  ].join("\n\n");

  // Note: Formspree is dispatched directly from the customer's browser to avoid AWS-IP spam quarantine.
  const tasks: Promise<unknown>[] = [
    sendWhatsAppMessage(ownerWhatsapp, ownerText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.customerEmail,
      subject: `New Ride Offer ${data.offerId}: $${data.proposedFare.toFixed(2)} CAD — ${data.customerName}`,
      text: ownerText,
      html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap;line-height:1.5;">${escapeHtml(ownerText)}</pre>`,
    }),
  ];

  if (data.customerEmail) {
    tasks.push(
      sendEmailNotification({
        to: data.customerEmail,
        replyTo: ownerEmail,
        subject: `Fare Offer Submitted (${data.offerId}) — Royal Twelve Limo`,
        text: customerText,
        html: `<p style="font-family:Arial,sans-serif;line-height:1.6;">${escapeHtml(customerText).replace(/\n/g, "<br/>")}</p>`,
      })
    );
  }

  return Promise.allSettled(tasks);
}

export async function notifyOfferStatusChanged(data: OfferNotificationData) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://royaltwelvelimo.com").replace(/\/$/, "");
  const resumeUrl = `${siteUrl}/?offerId=${encodeURIComponent(data.offerId)}#booking-quote-engine`;

  let headline = `Offer ${data.offerId} Update: ${data.status}`;
  let customerBody = "";

  if (data.status === "Accepted") {
    headline = `Offer Accepted ($${(data.agreedFare ?? data.proposedFare).toFixed(2)} CAD) — ${data.offerId}`;
    customerBody = `Great news ${data.customerName}! Your proposed Black SUV fare of $${(data.agreedFare ?? data.proposedFare).toFixed(2)} CAD (+ applicable taxes/fees) for ${data.pickup} → ${data.dropoff} has been APPROVED. Please complete and confirm your booking here: ${resumeUrl}`;
  } else if (data.status === "Rejected") {
    headline = `Offer Declined — ${data.offerId}`;
    customerBody = `Hello ${data.customerName}, your proposed fare of $${data.proposedFare.toFixed(2)} CAD for ${data.pickup} → ${data.dropoff} could not be accepted. You can submit a revised offer or book immediately at the standard fare ($${data.originalFare.toFixed(2)} CAD): ${resumeUrl}`;
  } else if (data.status === "Counter Offer Sent") {
    headline = `Driver Counter-Offer ($${(data.counterOfferFare ?? data.originalFare).toFixed(2)} CAD) — ${data.offerId}`;
    customerBody = `Hello ${data.customerName}, Royal Twelve Limo dispatch reviewed your $${data.proposedFare.toFixed(2)} CAD offer and sent a counter-offer of $${(data.counterOfferFare ?? data.originalFare).toFixed(2)} CAD (+ applicable taxes/fees). Review and Accept or Decline your counter-offer here: ${resumeUrl}`;
  } else if (data.status === "Counter Offer Accepted") {
    headline = `Customer Accepted Counter-Offer ($${(data.agreedFare ?? data.counterOfferFare ?? 0).toFixed(2)} CAD) — ${data.offerId}`;
    customerBody = `Thank you ${data.customerName}! Your agreed fare of $${(data.agreedFare ?? data.counterOfferFare ?? 0).toFixed(2)} CAD is now locked. Please finalize your booking confirmation here: ${resumeUrl}`;
  } else if (data.status === "Counter Offer Declined") {
    headline = `Counter-Offer Declined — ${data.offerId}`;
    customerBody = `Hello ${data.customerName}, you declined the counter-offer for ${data.offerId}. You may still book at the standard fare ($${data.originalFare.toFixed(2)} CAD) or submit a new offer anytime: ${resumeUrl}`;
  } else if (data.status === "Expired") {
    headline = `Offer Expired — ${data.offerId}`;
    customerBody = `Hello ${data.customerName}, your ride fare offer (${data.offerId}) has expired. You may submit a fresh offer or book directly at the standard fare: ${siteUrl}/#booking-quote-engine`;
  } else {
    customerBody = `Hello ${data.customerName}, the status of your ride offer (${data.offerId}) is now: ${data.status}.`;
  }

  const tasks: Promise<unknown>[] = [
    sendEmailNotification({
      to: ownerEmail,
      subject: `[Offer ${data.status}] ${data.offerId} — ${data.customerName}`,
      text: `${headline}\nRoute: ${data.pickup} -> ${data.dropoff}\nStatus: ${data.status}\nNote: ${data.note || "N/A"}`,
      html: `<p style="font-family:Arial,sans-serif;"><strong>${escapeHtml(headline)}</strong><br/>Route: ${escapeHtml(data.pickup)} &rarr; ${escapeHtml(data.dropoff)}<br/>Status: ${escapeHtml(data.status)}<br/>Note: ${escapeHtml(data.note || "N/A")}</p>`,
    }),
    sendWhatsAppMessage(ownerWhatsapp, `📋 *${headline}*\n${data.pickup} → ${data.dropoff}`),
  ];

  if (data.customerEmail) {
    tasks.push(
      sendEmailNotification({
        to: data.customerEmail,
        replyTo: ownerEmail,
        subject: `${headline} | Royal Twelve Limo`,
        text: customerBody,
        html: `<p style="font-family:Arial,sans-serif;line-height:1.6;">${escapeHtml(customerBody)}</p>`,
      })
    );
  }

  if (data.customerPhone) {
    tasks.push(sendWhatsAppMessage(data.customerPhone, customerBody));
  }

  return Promise.allSettled(tasks);
}


export interface CustomVehicleRequestNotificationData {
  requestId: string;
  preferredVehicle: string;
  passengers: number;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  additionalRequirements?: string | null;
  preferredBudget?: number | null;
  availabilityStatus: string;
  quotedFare?: number | null;
  status: string;
  adminNote?: string | null;
  bookingRef?: string | null;
}

export async function notifyCustomVehicleRequestSubmitted(data: CustomVehicleRequestNotificationData) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://royaltwelvelimo.com").replace(/\/$/, "");

  const ownerText = [
    `🚘 *NEW CUSTOM VEHICLE REQUEST: ${data.requestId}*`,
    `Preferred Vehicle: ${data.preferredVehicle}`,
    `Passengers: ${data.passengers}`,
    `Customer: ${data.customerName} (${data.customerPhone} | ${data.customerEmail})`,
    `Pickup: ${data.pickup}`,
    `Drop-off: ${data.dropoff}`,
    `Schedule: ${data.date} at ${data.time}`,
    data.preferredBudget ? `Preferred Budget: $${data.preferredBudget.toFixed(2)} CAD` : "Preferred Budget: Open / Quote Requested",
    data.additionalRequirements ? `Requirements: ${data.additionalRequirements}` : null,
    `Review & Quote in Admin Portal: ${siteUrl}/admin`,
  ]
    .filter(Boolean)
    .join("\n");

  const customerText = [
    `Hello ${data.customerName},`,
    `Thank you for your vehicle request (${data.requestId}) for a ${data.preferredVehicle}.`,
    `Our team will check availability and contact you with a personalized quotation. Please note that requested luxury vehicles are subject to availability and separate pricing confirmation.`,
    `For immediate assistance, call +1 (437) 214-9283.`,
  ].join("\n\n");

  // Note: Formspree is dispatched directly from the customer's browser to avoid AWS-IP spam quarantine.
  const tasks: Promise<unknown>[] = [
    sendWhatsAppMessage(ownerWhatsapp, ownerText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.customerEmail,
      subject: `Custom Vehicle Request ${data.requestId}: ${data.preferredVehicle} — ${data.customerName}`,
      text: ownerText,
      html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap;line-height:1.5;">${escapeHtml(ownerText)}</pre>`,
    }),
  ];

  if (data.customerEmail) {
    tasks.push(
      sendEmailNotification({
        to: data.customerEmail,
        replyTo: ownerEmail,
        subject: `Custom Vehicle Request Received (${data.requestId}) — Royal Twelve Limo`,
        text: customerText,
        html: `<p style="font-family:Arial,sans-serif;line-height:1.6;">${escapeHtml(customerText).replace(/\n/g, "<br/>")}</p>`,
      })
    );
  }

  return Promise.allSettled(tasks);
}

export async function notifyCustomVehicleRequestUpdated(data: CustomVehicleRequestNotificationData) {
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  let subject = `Vehicle Request Update (${data.requestId}) — Royal Twelve Limo`;
  let message = "";

  if (data.status === "Quoted" && data.quotedFare) {
    subject = `Personalized Quote for ${data.preferredVehicle} ($${data.quotedFare.toFixed(2)} CAD) — ${data.requestId}`;
    message = `Hello ${data.customerName}, we checked availability for your requested ${data.preferredVehicle} on ${data.date} at ${data.time} (${data.pickup} → ${data.dropoff}). Availability: ${data.availabilityStatus}. Personalized Quotation: $${data.quotedFare.toFixed(2)} CAD (+ applicable taxes/fees). ${data.adminNote ? `Note: ${data.adminNote}` : ""} Reply to this email or call +1 (437) 214-9283 to confirm.`;
  } else if (data.status === "Approved") {
    subject = `Custom Vehicle Request Approved (${data.requestId}) — Royal Twelve Limo`;
    message = `Hello ${data.customerName}, your request for a ${data.preferredVehicle} on ${data.date} at ${data.time} has been approved${data.quotedFare ? ` at $${data.quotedFare.toFixed(2)} CAD` : ""}. ${data.adminNote || ""} Call +1 (437) 214-9283 with any itinerary updates.`;
  } else if (data.status === "Declined") {
    subject = `Custom Vehicle Request Update (${data.requestId}) — Royal Twelve Limo`;
    message = `Hello ${data.customerName}, unfortunately the requested ${data.preferredVehicle} is unavailable for ${data.date} at ${data.time}. ${data.adminNote || ""} You may still book our owned executive Black Chevrolet Suburban (up to 6 passengers) directly on our website or call +1 (437) 214-9283.`;
  } else if (data.status === "Converted to Booking") {
    subject = `Booking Confirmed (${data.bookingRef}) for ${data.preferredVehicle} — Royal Twelve Limo`;
    message = `Hello ${data.customerName}, your custom vehicle request (${data.requestId}) has been converted into confirmed booking ${data.bookingRef} for a ${data.preferredVehicle} on ${data.date} at ${data.time}${data.quotedFare ? ` ($${data.quotedFare.toFixed(2)} CAD)` : ""}. Our 24/7 dispatch will coordinate chauffeur arrival directly at ${data.customerPhone}.`;
  } else {
    message = `Hello ${data.customerName}, availability for your vehicle request (${data.requestId} — ${data.preferredVehicle}) has been updated to: ${data.availabilityStatus}. ${data.adminNote || ""}`;
  }

  const tasks: Promise<unknown>[] = [];
  if (data.customerEmail) {
    tasks.push(
      sendEmailNotification({
        to: data.customerEmail,
        replyTo: ownerEmail,
        subject,
        text: message,
        html: `<p style="font-family:Arial,sans-serif;line-height:1.6;">${escapeHtml(message)}</p>`,
      })
    );
  }
  if (data.customerPhone) {
    tasks.push(sendWhatsAppMessage(data.customerPhone, message));
  }
  return Promise.allSettled(tasks);
}

export interface BookingStatusEmailData {
  bookingRef: string;
  bookingStatus: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  totalFare: number;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  flightNumber?: string | null;
}

export async function notifyBookingStatusChanged(
  data: BookingStatusEmailData
): Promise<{ customerEmailSent: boolean; customerEmailError?: string }> {
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const status = String(data.bookingStatus || "").trim();

  if (!["Confirmed", "Declined", "Completed"].includes(status)) {
    return { customerEmailSent: false };
  }

  const fareDisplay = `$${Number(data.totalFare || 0).toFixed(2)} CAD`;
  let subject = `Booking Update (${data.bookingRef}) — Royal Twelve Limo`;
  let badgeText = status.toUpperCase();
  let badgeBg = "#d4af63";
  let headline = `Booking Update: ${data.bookingRef}`;
  let leadParagraph = "";
  let reminderBox = "";

  if (status === "Confirmed") {
    subject = `Booking Confirmed (${data.bookingRef}) — Please Be Ready on Time | Royal Twelve Limo`;
    badgeText = "CONFIRMED & APPROVED";
    badgeBg = "#10b981";
    headline = "Your Chauffeur Booking is Approved!";
    leadParagraph = `Great news, ${data.customerName}! Your executive ride with Royal Twelve Limo has been officially approved and scheduled by dispatch. Please be ready at your pickup location on time.`;
    reminderBox =
      "Chauffeur Arrival Notice: Your professional chauffeur will arrive 10–15 minutes prior to your scheduled pickup time. For any last-minute changes, call 24/7 dispatch at +1 (437) 214-9283.";
  } else if (status === "Declined") {
    subject = `Booking Update (${data.bookingRef}) — Royal Twelve Limo`;
    badgeText = "UNABLE TO CONFIRM";
    badgeBg = "#f43f5e";
    headline = "Reservation Could Not Be Confirmed";
    leadParagraph = `Hello ${data.customerName}, unfortunately we are unable to confirm reservation ${data.bookingRef} for the requested time slot. Please call or message our 24/7 dispatch at +1 (437) 214-9283 so we can arrange an alternate pickup time or vehicle for you.`;
    reminderBox =
      "No payment has been collected for declined bookings. Reach out anytime at +1 (437) 214-9283 or royaltwelve.ca@gmail.com.";
  } else {
    subject = `Trip Completed & Receipt (${data.bookingRef}) — Royal Twelve Limo`;
    badgeText = "TRIP COMPLETED";
    badgeBg = "#3b82f6";
    headline = "Thank You for Riding with Royal Twelve Limo";
    leadParagraph = `Hello ${data.customerName}, your journey (${data.bookingRef}) has been marked as completed. Thank you for choosing Royal Twelve Limo — we look forward to serving you again soon!`;
    reminderBox =
      "Need another executive airport transfer or corporate chauffeur? Book anytime at royaltwelvelimo.com or call +1 (437) 214-9283.";
  }

  const textBody = [
    `ROYAL TWELVE LIMO — ${badgeText}`,
    ``,
    leadParagraph,
    ``,
    `Booking Reference: ${data.bookingRef}`,
    `Passenger: ${data.customerName}`,
    `Pickup Date & Time: ${data.date} at ${data.time} (America/Toronto)`,
    `Pickup Location: ${data.pickup}`,
    `Drop-off Location: ${data.dropoff}`,
    `Vehicle: ${data.vehicle}`,
    data.flightNumber ? `Flight Number: ${data.flightNumber}` : null,
    `Total Fare: ${fareDisplay}`,
    `Payment Method: ${data.paymentMethod || "Interac e-Transfer"} (${data.paymentStatus || "Pending Verification"})`,
    ``,
    reminderBox,
    ``,
    `24/7 Dispatch: +1 (437) 214-9283 | royaltwelve.ca@gmail.com`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #060b14; color: #f8fafc; border: 1px solid #d4af63; border-radius: 14px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0b1120 0%, #111827 100%); padding: 26px 24px; border-bottom: 1px solid rgba(212,175,99,0.35); text-align: center;">
        <div style="display: inline-block; padding: 5px 14px; border-radius: 999px; background: ${badgeBg}; color: #ffffff; font-size: 11px; font-weight: 800; letter-spacing: 1.4px; margin-bottom: 12px;">
          ${escapeHtml(badgeText)}
        </div>
        <h2 style="margin: 0; color: #f3e5ab; font-size: 22px; font-weight: 700;">${escapeHtml(headline)}</h2>
        <p style="margin: 6px 0 0; color: #94a3b8; font-size: 12px; letter-spacing: 0.6px;">ROYAL TWELVE LIMO • MISSISSAUGA &amp; GTA • REF ${escapeHtml(data.bookingRef)}</p>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #0f172a; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">${escapeHtml(leadParagraph)}</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 18px 0;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr><td style="padding: 5px 0; color: #64748b; width: 38%;">Booking Reference:</td><td style="padding: 5px 0; font-weight: 700; color: #0f172a;">${escapeHtml(data.bookingRef)}</td></tr>
            <tr><td style="padding: 5px 0; color: #64748b;">Schedule:</td><td style="padding: 5px 0; font-weight: 700; color: #0f172a;">${escapeHtml(data.date)} at ${escapeHtml(data.time)}</td></tr>
            <tr><td style="padding: 5px 0; color: #64748b;">Pickup:</td><td style="padding: 5px 0; color: #0f172a;">${escapeHtml(data.pickup)}</td></tr>
            <tr><td style="padding: 5px 0; color: #64748b;">Drop-off:</td><td style="padding: 5px 0; color: #0f172a;">${escapeHtml(data.dropoff)}</td></tr>
            <tr><td style="padding: 5px 0; color: #64748b;">Vehicle:</td><td style="padding: 5px 0; font-weight: 600; color: #0f172a;">${escapeHtml(data.vehicle)}</td></tr>
            ${data.flightNumber ? `<tr><td style="padding: 5px 0; color: #64748b;">Flight:</td><td style="padding: 5px 0; color: #0f172a;">${escapeHtml(data.flightNumber)}</td></tr>` : ""}
            <tr><td style="padding: 5px 0; color: #64748b;">Total Fare:</td><td style="padding: 5px 0; font-weight: 800; color: #b45309;">${escapeHtml(fareDisplay)}</td></tr>
            <tr><td style="padding: 5px 0; color: #64748b;">Payment:</td><td style="padding: 5px 0; color: #0f172a;">${escapeHtml(data.paymentMethod || "Interac e-Transfer")} (${escapeHtml(data.paymentStatus || "Pending Verification")})</td></tr>
          </table>
        </div>
        <div style="background: #fffbeb; border-left: 4px solid #d4af63; padding: 12px 14px; border-radius: 6px; font-size: 13px; color: #78350f;">
          ${escapeHtml(reminderBox)}
        </div>
        <p style="margin: 20px 0 0; font-size: 12px; color: #64748b; text-align: center;">
          Royal Twelve Limo • 24/7 Executive Dispatch: <strong>+1 (437) 214-9283</strong> • royaltwelve.ca@gmail.com
        </p>
      </div>
    </div>
  `;

  let customerEmailSent = false;
  let customerEmailError: string | undefined;

  if (data.customerEmail?.trim()) {
    const res = await sendEmailNotification({
      to: data.customerEmail.trim(),
      replyTo: ownerEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
    customerEmailSent = res.ok;
    customerEmailError = res.error;
  }

  if (data.customerPhone?.trim()) {
    await sendWhatsAppMessage(
      data.customerPhone.trim(),
      `🚘 *Royal Twelve Limo — ${badgeText}*\nRef: ${data.bookingRef}\n${leadParagraph}\n📅 ${data.date} at ${data.time}\n📍 ${data.pickup} → ${data.dropoff}\n📞 24/7 Dispatch: +1 (437) 214-9283`
    ).catch(() => {});
  }

  return { customerEmailSent, customerEmailError };
}
