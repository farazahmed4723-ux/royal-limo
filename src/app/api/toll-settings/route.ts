import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";
import {
  getTollProviderErrorLogs,
  getTollReconciliations,
  getTollRouteSettings,
  saveTollRouteSettings,
  upsertTollReconciliation,
} from "@/lib/tollSettingsStore";
import { getApiUsageStats } from "@/lib/rateLimit";

function getPasscode(req: NextRequest, body?: Record<string, unknown>): string {
  return (
    req.headers.get("x-admin-passcode") ||
    req.nextUrl.searchParams.get("passcode") ||
    (typeof body?.passcode === "string" ? body.passcode : "")
  );
}

// GET /api/toll-settings — Public reads basic express407Enabled flag; Admin passcode returns full settings, tables, error logs, reconciliations & usage
export async function GET(req: NextRequest) {
  try {
    const passcode = getPasscode(req);
    const settings = await getTollRouteSettings();

    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json({
        success: true,
        express407Enabled: settings.express407Enabled,
        minTimeSavingsMinutes: settings.minTimeSavingsMinutes,
      });
    }

    const [errorLogs, reconciliations] = await Promise.all([
      getTollProviderErrorLogs(),
      getTollReconciliations(),
    ]);

    return NextResponse.json({
      success: true,
      settings,
      errorLogs,
      reconciliations,
      usageStats: getApiUsageStats(),
      credentialsStatus: {
        nextPublicGoogleMaps: Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY),
        googleServerKey: Boolean(
          process.env.GOOGLE_ROUTES_API_KEY ||
            process.env.GOOGLE_PLACES_API_KEY ||
            process.env.GOOGLE_MAPS_SERVER_KEY
        ),
        tollGuruConfigured: Boolean(process.env.TOLLGURU_API_KEY),
      },
    });
  } catch (err: unknown) {
    console.error("GET /api/toll-settings error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load toll and route settings." },
      { status: 500 }
    );
  }
}

// PATCH /api/toll-settings — Admin update with required reason & audit logging
export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const passcode = getPasscode(req, body);

    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const action = typeof body.action === "string" ? body.action : "update_settings";

    if (action === "reconcile_toll") {
      const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
      const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
      const routeSummary = typeof body.routeSummary === "string" ? body.routeSummary.trim() : "";
      const tripDate = typeof body.tripDate === "string" ? body.tripDate.trim() : "";
      const estimatedTollCad = Number(body.estimatedTollCad || 0);
      const actualBilledTollCad =
        body.actualBilledTollCad === null || body.actualBilledTollCad === ""
          ? null
          : Number(body.actualBilledTollCad);
      const notes = typeof body.notes === "string" ? body.notes.trim() : undefined;

      if (!bookingId) {
        return NextResponse.json({ success: false, error: "bookingId is required." }, { status: 400 });
      }

      const saved = await upsertTollReconciliation({
        bookingId,
        customerName,
        routeSummary,
        tripDate,
        estimatedTollCad,
        actualBilledTollCad,
        provider: typeof body.provider === "string" ? body.provider : "official_407_table",
        rateVersion: typeof body.rateVersion === "string" ? body.rateVersion : null,
        notes,
      });

      return NextResponse.json({ success: true, reconciliation: saved });
    }

    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 3) {
      return NextResponse.json(
        {
          success: false,
          error: "A brief audit reason (minimum 3 characters) is required when updating toll & route settings.",
        },
        { status: 400 }
      );
    }

    const updates = (body.updates || {}) as Record<string, unknown>;
    const saved = await saveTollRouteSettings(updates, {
      adminIdentifier: typeof body.adminName === "string" ? body.adminName : "Royal 12 Admin",
      action: typeof body.auditAction === "string" ? body.auditAction : "Updated Toll & Route Settings",
      targetId: typeof body.targetId === "string" ? body.targetId : undefined,
      previousValue: typeof body.previousValue === "string" ? body.previousValue : undefined,
      newValue: typeof body.newValue === "string" ? body.newValue : undefined,
      reason,
    });

    return NextResponse.json({ success: true, settings: saved });
  } catch (err: unknown) {
    console.error("PATCH /api/toll-settings error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to save toll and route settings." },
      { status: 500 }
    );
  }
}
