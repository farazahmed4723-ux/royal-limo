import { NextRequest, NextResponse } from "next/server";
import { getPricingConfig, updatePricingConfig } from "@/lib/offerStore";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";

export async function GET() {
  try {
    const config = await getPricingConfig();
    return NextResponse.json({ success: true, config });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load pricing configuration.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const passcode = req.headers.get("x-admin-passcode");
    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Valid admin passcode required to modify pricing or negotiation controls." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const updated = await updatePricingConfig(body || {});
    return NextResponse.json({
      success: true,
      message: "Black SUV pricing and negotiation controls updated.",
      config: updated,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update pricing configuration.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
