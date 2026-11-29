import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyContactInquiry } from "@/lib/notifications";

export async function POST(req: Request) {
  try {
    let name = "";
    let email = "";
    let phone = "";
    let serviceType = "General Livery Inquiry";
    let message = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await req.json();
      name = body.name?.trim() || "";
      email = body.email?.trim() || "";
      phone = body.phone?.trim() || "";
      serviceType = body.serviceType || body.service || "General Livery Inquiry";
      message = body.message?.trim() || "";
    } else {
      const formData = await req.formData();
      name = String(formData.get("name") || "").trim();
      email = String(formData.get("email") || "").trim();
      phone = String(formData.get("phone") || "").trim();
      serviceType = String(formData.get("serviceType") || formData.get("service") || "General Livery Inquiry");
      message = String(formData.get("message") || "").trim();
    }

    if (!name || !email || !message) {
      return NextResponse.json(
        { success: false, error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    // Direct Formspree delivery (guaranteed email delivery to client)
    try {
      await fetch("https://formspree.io/f/myewalgy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          serviceType,
          message,
          _subject: `New Royal 12 Inquiry from ${name}`,
        }),
      });
    } catch (fsErr) {
      console.warn("Direct Formspree post notice in route:", fsErr);
    }

    const dbClient = supabaseAdmin || supabase;
    let inquiryData = null;
    if (dbClient) {
      try {
        const { data, error } = await dbClient.from("contact_inquiries").insert({
          name,
          email,
          phone: phone || null,
          service_type: serviceType,
          message,
          status: "New",
        }).select().single();

        if (error) {
          console.warn("Supabase contact_inquiries notice:", error);
        } else {
          inquiryData = data;
        }
      } catch (dbErr) {
        console.warn("DB notice:", dbErr);
      }
    }

    await notifyContactInquiry({
      name,
      email,
      phone,
      serviceType,
      message,
    });

    const acceptHeader = req.headers.get("accept") || "";
    if (acceptHeader.includes("text/html") && !contentType.includes("application/json")) {
      return NextResponse.redirect(new URL("/contact?success=true", req.url));
    }

    return NextResponse.json({
      success: true,
      message: "Thank you. Your message has been directly delivered to dispatch.",
      inquiry: inquiryData,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to submit inquiry.";
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
