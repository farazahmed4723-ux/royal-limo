import fs from "fs";
import path from "path";
import os from "os";
import { supabaseAdmin } from "./supabase";
import {
  Annual407RateTable,
  DEFAULT_ANNUAL_407_RATE_TABLES,
  Official407VehicleClass,
} from "./toll407Rates";
import { VehicleCategory } from "./pricing";

export type TollProviderId =
  | "tollguru"
  | "google_routes"
  | "official_407_table"
  | "manual_admin";

export interface VehicleTollClassificationConfig {
  vehicleCategory: VehicleCategory;
  makeModel: string;
  lengthMeters: number; // Official 407 Light Vehicle threshold: < 6.09 m (20 ft) and < 5,000 kg
  heightMeters: number;
  grossWeightKg: number;
  axleCount: number;
  hasTrailer: boolean;
  official407Class: Official407VehicleClass;
  tollGuruVehicleType: string; // e.g., "2AxlesAuto"
  transponderInstalled: boolean;
  notes: string;
}

export interface TollManualOverrideAuditEntry {
  id: string;
  timestamp: string;
  adminIdentifier: string;
  action: string;
  targetId?: string;
  previousValue?: string;
  newValue?: string;
  reason: string;
}

export interface TollProviderErrorLog {
  id: string;
  timestamp: string;
  provider: TollProviderId;
  message: string;
  statusCode?: number;
  origin?: string;
  destination?: string;
}

export interface TollReconciliationRecord {
  id: string;
  bookingId: string;
  customerName: string;
  routeSummary: string;
  tripDate: string;
  estimatedTollCad: number;
  actualBilledTollCad: number | null;
  varianceCad: number | null;
  provider: string;
  rateVersion: string | null;
  status: "Pending Actuals" | "Reconciled" | "Variance Flagged";
  notes?: string;
  updatedAt: string;
}

export interface TollRouteSettings {
  express407Enabled: boolean;
  minTimeSavingsMinutes: number; // Minimum meaningful travel-time benefit to show 407 Express option
  providerPriority: TollProviderId[];
  allowGoogleRoutesTollFallback: boolean; // Only when verified for light vehicle & 407 ETR coverage
  vehicleClassifications: Record<VehicleCategory, VehicleTollClassificationConfig>;
  annualRateTables: Annual407RateTable[];
  auditLogs: TollManualOverrideAuditEntry[];
  updatedAt: string;
}

// Verified Physical Vehicle Toll Classifications (independent of marketing categories)
// Chevrolet Suburban: 5.733 m length (< 6.09 m), 1.923 m height, ~3,447 kg GVWR (< 5,000 kg), 2 axles, no trailer
// => Official 407 ETR Light Vehicle (TollGuru: 2AxlesAuto)
export const DEFAULT_TOLL_ROUTE_SETTINGS: TollRouteSettings = {
  express407Enabled: true,
  minTimeSavingsMinutes: 3,
  providerPriority: ["tollguru", "google_routes", "official_407_table", "manual_admin"],
  allowGoogleRoutesTollFallback: true,
  vehicleClassifications: {
    "Black SUV": {
      vehicleCategory: "Black SUV",
      makeModel: "Chevrolet Suburban (Full-Size Executive SUV)",
      lengthMeters: 5.733,
      heightMeters: 1.923,
      grossWeightKg: 3447,
      axleCount: 2,
      hasTrailer: false,
      official407Class: "light",
      tollGuruVehicleType: "2AxlesAuto",
      transponderInstalled: true,
      notes:
        "Verified against official 407 ETR Light Vehicle criteria (< 5,000 kg GVWR and < 6.09 m / 20 ft length, 2 axles, no trailer).",
    },
    Black: {
      vehicleCategory: "Black",
      makeModel: "Executive Black Sedan",
      lengthMeters: 4.95,
      heightMeters: 1.47,
      grossWeightKg: 2350,
      axleCount: 2,
      hasTrailer: false,
      official407Class: "light",
      tollGuruVehicleType: "2AxlesAuto",
      transponderInstalled: true,
      notes: "Standard 2-axle light passenger vehicle (< 5,000 kg, < 6.09 m) — Official 407 ETR Light Vehicle.",
    },
  },
  annualRateTables: DEFAULT_ANNUAL_407_RATE_TABLES,
  auditLogs: [],
  updatedAt: new Date().toISOString(),
};

const STORE_DIR = path.join(os.tmpdir(), "royal12_toll_store");
const SETTINGS_FILE = path.join(STORE_DIR, "toll_settings.json");
const ERRORS_FILE = path.join(STORE_DIR, "toll_provider_errors.json");
const RECON_FILE = path.join(STORE_DIR, "toll_reconciliations.json");

declare global {
  var __royal12TollSettingsCache: TollRouteSettings | undefined;
  var __royal12TollErrorsCache: TollProviderErrorLog[] | undefined;
  var __royal12TollReconCache: TollReconciliationRecord[] | undefined;
}

function ensureStoreDir() {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
  } catch {
    // Serverless read-only fs fallback handled by globalThis
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      return JSON.parse(raw) as T;
    }
  } catch {
    // ignore
  }
  return fallback;
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    ensureStoreDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // ignore
  }
}

export async function getTollRouteSettings(): Promise<TollRouteSettings> {
  if (globalThis.__royal12TollSettingsCache) {
    return globalThis.__royal12TollSettingsCache;
  }

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      const { data, error } = await supabase
        .from("toll_route_settings")
        .select("settings_json, updated_at")
        .eq("id", "default")
        .single();
      if (!error && data?.settings_json) {
        const merged = mergeTollSettings(data.settings_json as Partial<TollRouteSettings>);
        globalThis.__royal12TollSettingsCache = merged;
        return merged;
      }
    }
  } catch {
    // Table may not be migrated yet; fall through cleanly
  }

  const fromDisk = readJsonFile<Partial<TollRouteSettings> | null>(SETTINGS_FILE, null);
  const merged = mergeTollSettings(fromDisk || {});
  globalThis.__royal12TollSettingsCache = merged;
  return merged;
}

function mergeTollSettings(partial: Partial<TollRouteSettings>): TollRouteSettings {
  return {
    ...DEFAULT_TOLL_ROUTE_SETTINGS,
    ...partial,
    vehicleClassifications: {
      "Black SUV": {
        ...DEFAULT_TOLL_ROUTE_SETTINGS.vehicleClassifications["Black SUV"],
        ...(partial.vehicleClassifications?.["Black SUV"] || {}),
      },
      Black: {
        ...DEFAULT_TOLL_ROUTE_SETTINGS.vehicleClassifications.Black,
        ...(partial.vehicleClassifications?.Black || {}),
      },
    },
    annualRateTables:
      Array.isArray(partial.annualRateTables) && partial.annualRateTables.length > 0
        ? partial.annualRateTables
        : DEFAULT_ANNUAL_407_RATE_TABLES,
    auditLogs: Array.isArray(partial.auditLogs) ? partial.auditLogs : [],
    updatedAt: partial.updatedAt || new Date().toISOString(),
  };
}

export async function saveTollRouteSettings(
  updates: Partial<TollRouteSettings>,
  auditEntry?: Omit<TollManualOverrideAuditEntry, "id" | "timestamp">
): Promise<TollRouteSettings> {
  const current = await getTollRouteSettings();
  const nextAudit = [...(current.auditLogs || [])];
  if (auditEntry) {
    nextAudit.unshift({
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      ...auditEntry,
    });
  }

  const next: TollRouteSettings = mergeTollSettings({
    ...current,
    ...updates,
    vehicleClassifications: {
      "Black SUV": {
        ...current.vehicleClassifications["Black SUV"],
        ...(updates.vehicleClassifications?.["Black SUV"] || {}),
      },
      Black: {
        ...current.vehicleClassifications.Black,
        ...(updates.vehicleClassifications?.Black || {}),
      },
    },
    annualRateTables: updates.annualRateTables || current.annualRateTables,
    auditLogs: nextAudit.slice(0, 200),
    updatedAt: new Date().toISOString(),
  });

  globalThis.__royal12TollSettingsCache = next;
  writeJsonFile(SETTINGS_FILE, next);

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      await supabase.from("toll_route_settings").upsert(
        {
          id: "default",
          settings_json: next,
          updated_at: next.updatedAt,
        },
        { onConflict: "id" }
      );
    }
  } catch {
    // Fallback already persisted
  }

  return next;
}

export async function logTollProviderError(
  entry: Omit<TollProviderErrorLog, "id" | "timestamp">
): Promise<void> {
  const logItem: TollProviderErrorLog = {
    id: `TERR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };

  const existing = await getTollProviderErrorLogs();
  const updated = [logItem, ...existing].slice(0, 100);
  globalThis.__royal12TollErrorsCache = updated;
  writeJsonFile(ERRORS_FILE, updated);

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      await supabase.from("toll_provider_error_logs").insert({
        id: logItem.id,
        provider: logItem.provider,
        message: logItem.message,
        status_code: logItem.statusCode ?? null,
        origin: logItem.origin ?? null,
        destination: logItem.destination ?? null,
        created_at: logItem.timestamp,
      });
    }
  } catch {
    // Non-fatal if table not yet created
  }
}

export async function getTollProviderErrorLogs(): Promise<TollProviderErrorLog[]> {
  if (globalThis.__royal12TollErrorsCache) {
    return globalThis.__royal12TollErrorsCache;
  }

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      const { data, error } = await supabase
        .from("toll_provider_error_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!error && Array.isArray(data)) {
        const mapped: TollProviderErrorLog[] = data.map((row) => ({
          id: String(row.id),
          timestamp: String(row.created_at),
          provider: row.provider as TollProviderId,
          message: String(row.message),
          statusCode: row.status_code ?? undefined,
          origin: row.origin ?? undefined,
          destination: row.destination ?? undefined,
        }));
        globalThis.__royal12TollErrorsCache = mapped;
        return mapped;
      }
    }
  } catch {
    // fall back
  }

  const fromDisk = readJsonFile<TollProviderErrorLog[]>(ERRORS_FILE, []);
  globalThis.__royal12TollErrorsCache = fromDisk;
  return fromDisk;
}

export async function getTollReconciliations(): Promise<TollReconciliationRecord[]> {
  if (globalThis.__royal12TollReconCache) {
    return globalThis.__royal12TollReconCache;
  }

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      const { data, error } = await supabase
        .from("toll_reconciliations")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(150);
      if (!error && Array.isArray(data)) {
        const mapped: TollReconciliationRecord[] = data.map((r) => ({
          id: String(r.id),
          bookingId: String(r.booking_id),
          customerName: String(r.customer_name || ""),
          routeSummary: String(r.route_summary || ""),
          tripDate: String(r.trip_date || ""),
          estimatedTollCad: Number(r.estimated_toll_cad || 0),
          actualBilledTollCad:
            r.actual_billed_toll_cad === null || r.actual_billed_toll_cad === undefined
              ? null
              : Number(r.actual_billed_toll_cad),
          varianceCad:
            r.variance_cad === null || r.variance_cad === undefined
              ? null
              : Number(r.variance_cad),
          provider: String(r.provider || ""),
          rateVersion: r.rate_version ? String(r.rate_version) : null,
          status: (r.status as TollReconciliationRecord["status"]) || "Pending Actuals",
          notes: r.notes ? String(r.notes) : undefined,
          updatedAt: String(r.updated_at),
        }));
        globalThis.__royal12TollReconCache = mapped;
        return mapped;
      }
    }
  } catch {
    // fall back
  }

  const fromDisk = readJsonFile<TollReconciliationRecord[]>(RECON_FILE, []);
  globalThis.__royal12TollReconCache = fromDisk;
  return fromDisk;
}

export async function upsertTollReconciliation(
  record: Omit<TollReconciliationRecord, "id" | "varianceCad" | "status" | "updatedAt"> & {
    id?: string;
    status?: TollReconciliationRecord["status"];
  }
): Promise<TollReconciliationRecord> {
  const list = await getTollReconciliations();
  const existingIdx = list.findIndex(
    (r) => r.bookingId === record.bookingId || (record.id && r.id === record.id)
  );

  const actual =
    typeof record.actualBilledTollCad === "number" && Number.isFinite(record.actualBilledTollCad)
      ? Math.round((record.actualBilledTollCad + Number.EPSILON) * 100) / 100
      : null;

  const variance =
    actual !== null
      ? Math.round((actual - record.estimatedTollCad + Number.EPSILON) * 100) / 100
      : null;

  const computedStatus: TollReconciliationRecord["status"] =
    record.status ||
    (actual === null
      ? "Pending Actuals"
      : Math.abs(variance || 0) > 1.5
        ? "Variance Flagged"
        : "Reconciled");

  const nextItem: TollReconciliationRecord = {
    id: record.id || (existingIdx >= 0 ? list[existingIdx].id : `REC-${Date.now()}`),
    bookingId: record.bookingId,
    customerName: record.customerName,
    routeSummary: record.routeSummary,
    tripDate: record.tripDate,
    estimatedTollCad: record.estimatedTollCad,
    actualBilledTollCad: actual,
    varianceCad: variance,
    provider: record.provider,
    rateVersion: record.rateVersion,
    status: computedStatus,
    notes: record.notes,
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...list];
  if (existingIdx >= 0) nextList[existingIdx] = nextItem;
  else nextList.unshift(nextItem);

  globalThis.__royal12TollReconCache = nextList.slice(0, 150);
  writeJsonFile(RECON_FILE, globalThis.__royal12TollReconCache);

  try {
    const supabase = supabaseAdmin;
    if (supabase) {
      await supabase.from("toll_reconciliations").upsert(
        {
          id: nextItem.id,
          booking_id: nextItem.bookingId,
          customer_name: nextItem.customerName,
          route_summary: nextItem.routeSummary,
          trip_date: nextItem.tripDate,
          estimated_toll_cad: nextItem.estimatedTollCad,
          actual_billed_toll_cad: nextItem.actualBilledTollCad,
          variance_cad: nextItem.varianceCad,
          provider: nextItem.provider,
          rate_version: nextItem.rateVersion,
          status: nextItem.status,
          notes: nextItem.notes ?? null,
          updated_at: nextItem.updatedAt,
        },
        { onConflict: "id" }
      );
    }
  } catch {
    // non-fatal
  }

  return nextItem;
}
