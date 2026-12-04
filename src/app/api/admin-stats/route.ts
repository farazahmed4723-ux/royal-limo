import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import os from "os";
import { supabaseAdmin } from "@/lib/supabase";
import { isAuthorizedAdminPasscode } from "@/lib/fareSecurity";

export interface AdminStatsOverride {
  enabled: boolean;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  verifiedRevenue: number;
  pendingRevenue: number;
  updatedAt: string;
}

const DEFAULT_OVERRIDE: AdminStatsOverride = {
  enabled: false,
  totalBookings: 0,
  pendingBookings: 0,
  confirmedBookings: 0,
  completedBookings: 0,
  verifiedRevenue: 0,
  pendingRevenue: 0,
  updatedAt: new Date().toISOString(),
};

const STORE_FILE = path.join(os.tmpdir(), "royal12_admin_stats_override.json");

declare global {
  var __royal12AdminStatsOverride: AdminStatsOverride | undefined;
}

async function loadOverride(): Promise<AdminStatsOverride> {
  if (globalThis.__royal12AdminStatsOverride) {
    return globalThis.__royal12AdminStatsOverride;
  }

  try {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from("pricing_settings")
        .select("config")
        .eq("id", "admin_dashboard_stats")
        .single();
      if (!error && data?.config) {
        const merged = { ...DEFAULT_OVERRIDE, ...(data.config as Partial<AdminStatsOverride>) };
        globalThis.__royal12AdminStatsOverride = merged;
        return merged;
      }
    }
  } catch {
    // fall back
  }

  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as Partial<AdminStatsOverride>;
      const merged = { ...DEFAULT_OVERRIDE, ...parsed };
      globalThis.__royal12AdminStatsOverride = merged;
      return merged;
    }
  } catch {
    // ignore
  }

  return DEFAULT_OVERRIDE;
}

async function saveOverride(next: AdminStatsOverride): Promise<AdminStatsOverride> {
  globalThis.__royal12AdminStatsOverride = next;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // ignore
  }

  try {
    if (supabaseAdmin) {
      await supabaseAdmin.from("pricing_settings").upsert(
        {
          id: "admin_dashboard_stats",
          config: next,
          updated_at: next.updatedAt,
        },
        { onConflict: "id" }
      );
    }
  } catch {
    // ignore
  }

  return next;
}

function getPasscode(req: NextRequest, body?: Record<string, unknown>): string {
  return (
    req.headers.get("x-admin-passcode") ||
    req.nextUrl.searchParams.get("passcode") ||
    (typeof body?.passcode === "string" ? body.passcode : "")
  );
}

export async function GET(req: NextRequest) {
  const passcode = getPasscode(req);
  if (!isAuthorizedAdminPasscode(passcode)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  const override = await loadOverride();
  return NextResponse.json({ success: true, override });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const passcode = getPasscode(req, body);
    if (!isAuthorizedAdminPasscode(passcode)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const mode = typeof body.mode === "string" ? body.mode : "custom";

    if (mode === "auto") {
      const saved = await saveOverride({
        ...DEFAULT_OVERRIDE,
        enabled: false,
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({
        success: true,
        message: "Dashboard stats switched back to automatic live calculation.",
        override: saved,
      });
    }

    if (mode === "reset_zero") {
      const saved = await saveOverride({
        enabled: true,
        totalBookings: 0,
        pendingBookings: 0,
        confirmedBookings: 0,
        completedBookings: 0,
        verifiedRevenue: 0,
        pendingRevenue: 0,
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({
        success: true,
        message: "Dashboard counters and CAD revenue reset to $0.",
        override: saved,
      });
    }

    const num = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
    };

    const saved = await saveOverride({
      enabled: true,
      totalBookings: Math.round(num(body.totalBookings)),
      pendingBookings: Math.round(num(body.pendingBookings)),
      confirmedBookings: Math.round(num(body.confirmedBookings)),
      completedBookings: Math.round(num(body.completedBookings)),
      verifiedRevenue: num(body.verifiedRevenue),
      pendingRevenue: num(body.pendingRevenue),
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: "Custom dashboard stats saved successfully.",
      override: saved,
    });
  } catch (err: unknown) {
    console.error("PATCH /api/admin-stats error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to save dashboard stats." },
      { status: 500 }
    );
  }
}
