import nodemailer from "nodemailer";

const DEFAULT_OWNER_WHATSAPP = "+14372149283";
const DEFAULT_OWNER_EMAIL = "royaltwelve.ca@gmail.com";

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
  try {
    const res = await fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(formData),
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
  paymentMethod: string;
}

export async function notifyBookingCreated(data: BookingNotificationPayload) {
  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER || DEFAULT_OWNER_WHATSAPP;
  const ownerEmail = process.env.OWNER_EMAIL || DEFAULT_OWNER_EMAIL;
  const formattedFare = `$${Number(data.fareAmount || 0).toFixed(2)} CAD`;

  const ownerWaText = [
    `🚘 *NEW ROYAL 12 BOOKING: ${data.bookingRef}*`,
    `Passenger: ${data.customerName}`,
    `Phone: ${data.customerPhone}`,
    `Email: ${data.customerEmail}`,
    `Pickup: ${data.pickup}`,
    `Drop-off: ${data.dropoff}`,
    `Schedule: ${data.date} at ${data.time}`,
    `Vehicle: ${data.vehicle}`,
    `Passengers: ${data.passengers ?? 1} | Luggage: ${data.luggage ?? 1}`,
    data.flightNumber ? `Flight: ${data.flightNumber}` : null,
    `Total Quoted: ${formattedFare} (${data.paymentMethod})`,
    data.specialRequests ? `Notes: ${data.specialRequests}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const customerWaText = [
    `Hello ${data.customerName}, thank you for booking with *Royal Twelve Limo*!`,
    ``,
    `✅ *Booking Reference:* ${data.bookingRef}`,
    `📍 *Pickup:* ${data.pickup}`,
    `🏁 *Drop-off:* ${data.dropoff}`,
    `🗓 *Schedule:* ${data.date} at ${data.time}`,
    `🚘 *Vehicle:* ${data.vehicle}`,
    `💳 *Quoted Total:* ${formattedFare} (${data.paymentMethod})`,
    ``,
    `Our dispatch team is reviewing your reservation and will assign your executive chauffeur shortly. For 24/7 assistance, call +1 (437) 214-9283.`,
  ].join("\n");

  const detailsRows = [
    ["Booking Reference", data.bookingRef],
    ["Customer", `${data.customerName} (${data.customerPhone})`],
    ["Customer Email", data.customerEmail],
    ["Pickup", data.pickup],
    ["Drop-off", data.dropoff],
    ["Date & Time", `${data.date} at ${data.time}`],
    ["Vehicle", data.vehicle],
    ["Passengers / Luggage", `${data.passengers ?? 1} Pax / ${data.luggage ?? 1} Bags`],
    ["Flight Number", data.flightNumber || "N/A"],
    ["Payment Method", data.paymentMethod],
    ["Quoted Total", formattedFare],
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

  const tasks: Promise<unknown>[] = [
    // 1. Formspree guaranteed delivery
    sendFormspree({
      type: "BOOKING_RESERVATION",
      bookingRef: data.bookingRef,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      pickup: data.pickup,
      dropoff: data.dropoff,
      schedule: `${data.date} at ${data.time}`,
      vehicle: data.vehicle,
      passengers: String(data.passengers ?? 1),
      luggage: String(data.luggage ?? 1),
      flightNumber: data.flightNumber || "N/A",
      fareAmount: formattedFare,
      paymentMethod: data.paymentMethod,
      specialRequests: data.specialRequests || "None",
      _subject: `New Limo Booking ${data.bookingRef} — ${data.customerName} (${formattedFare})`,
    }),
    sendWhatsAppMessage(ownerWhatsapp, ownerWaText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.customerEmail,
      subject: `New Limo Booking ${data.bookingRef} — ${data.customerName} (${formattedFare})`,
      text: ownerWaText,
      html: ownerEmailHtml,
    }),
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

  return Promise.allSettled(tasks);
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

  const ownerWaText = [
    `📋 *NEW FLAT-RATE QUOTE REQUEST: ${data.quoteId}*`,
    `Service: ${data.serviceName || "Chauffeur Service"}`,
    `Name: ${data.name}`,
    `Phone: ${data.phone}`,
    `Email: ${data.email}`,
    `Pickup: ${data.pickup}`,
    `Drop-off: ${data.dropoff}`,
    `Date/Time: ${data.date || "Flexible"} ${data.time || ""}`,
    `Vehicle: ${data.vehicle || "Chevrolet Suburban Premier"}`,
    `Passengers: ${data.passengers || 1} | Luggage: ${data.luggage || 1}`,
    data.flightNumber ? `Flight: ${data.flightNumber}` : null,
    data.notes ? `Notes: ${data.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const customerWaText = [
    `Hello ${data.name}, we received your quote request (*${data.quoteId}*) at *Royal Twelve Limo*!`,
    `📍 ${data.pickup} → ${data.dropoff}`,
    `Our dispatch team will send your guaranteed flat-rate quote within 2 business hours. Urgent ride? Call +1 (437) 214-9283.`,
  ].join("\n");

  return Promise.allSettled([
    // 1. Formspree guaranteed delivery
    sendFormspree({
      type: "QUOTE_REQUEST",
      quoteId: data.quoteId,
      name: data.name,
      phone: data.phone,
      email: data.email,
      pickup: data.pickup,
      dropoff: data.dropoff,
      dateTime: `${data.date || "Flexible"} ${data.time || ""}`,
      vehicle: data.vehicle || "Chevrolet Suburban Premier",
      passengers: String(data.passengers || 1),
      luggage: String(data.luggage || 1),
      flightNumber: data.flightNumber || "N/A",
      serviceName: data.serviceName || "Chauffeur Service",
      notes: data.notes || "None",
      _subject: `New Quote Request ${data.quoteId} — ${data.name}`,
    }),
    sendWhatsAppMessage(ownerWhatsapp, ownerWaText),
    sendWhatsAppMessage(data.phone, customerWaText),
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.email,
      subject: `New Quote Request ${data.quoteId} — ${data.name}`,
      text: ownerWaText,
      html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap;">${escapeHtml(ownerWaText)}</pre>`,
    }),
    sendEmailNotification({
      to: data.email,
      replyTo: ownerEmail,
      subject: `Royal Twelve Limo Quote Request Received (${data.quoteId})`,
      text: customerWaText,
      html: `<p>${escapeHtml(customerWaText).replace(/\n/g, "<br/>")}</p>`,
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

  const ownerText = [
    `✉️ *NEW WEBSITE INQUIRY*`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || "N/A"}`,
    `Service: ${data.serviceType || "General Inquiry"}`,
    `Message: ${data.message}`,
  ].join("\n");

  return Promise.allSettled([
    // 1. Formspree — guaranteed delivery (no credentials needed)
    sendFormspree({
      name: data.name,
      email: data.email,
      phone: data.phone || "N/A",
      serviceType: data.serviceType || "General Inquiry",
      message: data.message,
      _subject: `New Inquiry from ${data.name} — Royal Twelve Limo`,
    }),
    // 2. WhatsApp via Twilio
    sendWhatsAppMessage(ownerWhatsapp, ownerText),
    // 3. Gmail / Resend email
    sendEmailNotification({
      to: ownerEmail,
      replyTo: data.email,
      subject: `New Inquiry from ${data.name} — Royal Twelve Limo`,
      text: ownerText,
      html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap;">${escapeHtml(ownerText)}</pre>`,
    }),
  ]);
}
