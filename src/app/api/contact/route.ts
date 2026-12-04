import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { notifyContactInquiry } from "@/lib/notifications";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";

export async function GET(req: NextRequest) {
  try {
    const passcode =
      req.headers.get("x-admin-passcode") || req.nextUrl.searchParams.get("passcode") || "";
    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("contact_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ success: true, inquiries: [] });
    }

    return NextResponse.json({ success: true, inquiries: data || [] });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to load inquiries.";
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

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
      serviceType =
        String(formData.get("serviceType") || formData.get("service") || "General Livery Inquiry");
      message = String(formData.get("message") || "").trim();
    }

    if (!name || !email || !message) {
      return NextResponse.json(
        { success: false, error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    const dbClient = supabaseAdmin || supabase;
    let inquiryData = null;
    if (dbClient) {
      try {
        const { data, error } = await dbClient
          .from("contact_inquiries")
          .insert({
            name,
            email,
            phone: phone || null,
            service_type: serviceType,
            message,
            status: "New",
          })
          .select()
          .single();

        if (error) {
          console.warn("Supabase contact_inquiries notice:", error);
        } else {
          inquiryData = data;
        }
      } catch (dbErr) {
        console.warn("DB notice:", dbErr);
      }
    }

    // Dispatches single clean Formspree + WhatsApp + Email alert with Admin Portal link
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
