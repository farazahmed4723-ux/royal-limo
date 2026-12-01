import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { roundCurrency } from "@/lib/pricing";

export type VehicleRequestStatus =
  | "Pending Review"
  | "Quoted"
  | "Approved"
  | "Declined"
  | "Converted to Booking";

export type VehicleAvailabilityStatus = "Pending Check" | "Available" | "Unavailable";

export interface VehicleRequestHistoryEntry {
  timestamp: string;
  action: string;
  actor: "customer" | "admin";
  status: VehicleRequestStatus;
  note?: string;
}

export interface CustomVehicleRequest {
  id: string;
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
  availabilityStatus: VehicleAvailabilityStatus;
  quotedFare?: number | null;
  adminNote?: string | null;
  status: VehicleRequestStatus;
  bookingRef?: string | null;
  createdAt: string;
  updatedAt: string;
  history: VehicleRequestHistoryEntry[];
}

interface LocalVehicleRequestStore {
  requests: Record<string, CustomVehicleRequest>;
}

const FALLBACK_PATH = path.join(os.tmpdir(), "royal12-vehicle-requests-store.json");

const globalReqStore = globalThis as unknown as {
  __royal12VehicleRequestStore?: LocalVehicleRequestStore;
};

function loadLocalStore(): LocalVehicleRequestStore {
  if (globalReqStore.__royal12VehicleRequestStore) {
    return globalReqStore.__royal12VehicleRequestStore;
  }

  try {
    if (fs.existsSync(FALLBACK_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(FALLBACK_PATH, "utf8")) as Partial<LocalVehicleRequestStore>;
      const hydrated: LocalVehicleRequestStore = { requests: parsed.requests || {} };
      globalReqStore.__royal12VehicleRequestStore = hydrated;
      return hydrated;
    }
  } catch {
    // ignore read error
  }

  const initial: LocalVehicleRequestStore = { requests: {} };
  globalReqStore.__royal12VehicleRequestStore = initial;
  return initial;
}

function persistLocalStore(store: LocalVehicleRequestStore): void {
  globalReqStore.__royal12VehicleRequestStore = store;
  try {
    fs.writeFileSync(FALLBACK_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // keep safely in memory
  }
}

function mapDbRowToRequest(row: Record<string, unknown>): CustomVehicleRequest {
  return {
    id: String(row.request_ref || row.id),
    preferredVehicle: String(row.preferred_vehicle || ""),
    passengers: Number(row.passenger_count || 1),
    pickup: String(row.pickup_address || ""),
    dropoff: String(row.dropoff_address || ""),
    date: String(row.pickup_date || ""),
    time: String(row.pickup_time || ""),
    customerName: String(row.customer_name || ""),
    customerPhone: String(row.customer_phone || ""),
    customerEmail: String(row.customer_email || ""),
    additionalRequirements: row.additional_requirements ? String(row.additional_requirements) : null,
    preferredBudget:
      row.preferred_budget !== null && row.preferred_budget !== undefined
        ? Number(row.preferred_budget)
        : null,
    availabilityStatus: (row.availability_status as VehicleAvailabilityStatus) || "Pending Check",
    quotedFare:
      row.quoted_fare !== null && row.quoted_fare !== undefined ? Number(row.quoted_fare) : null,
    adminNote: row.admin_note ? String(row.admin_note) : null,
    status: (row.status as VehicleRequestStatus) || "Pending Review",
    bookingRef: row.booking_ref ? String(row.booking_ref) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    history: Array.isArray(row.history) ? (row.history as VehicleRequestHistoryEntry[]) : [],
  };
}

function mapRequestToDbRow(req: CustomVehicleRequest): Record<string, unknown> {
  return {
    request_ref: req.id,
    preferred_vehicle: req.preferredVehicle,
    passenger_count: req.passengers,
    pickup_address: req.pickup,
    dropoff_address: req.dropoff,
    pickup_date: req.date,
    pickup_time: req.time,
    customer_name: req.customerName,
    customer_phone: req.customerPhone,
    customer_email: req.customerEmail,
    additional_requirements: req.additionalRequirements ?? null,
    preferred_budget: req.preferredBudget ?? null,
    availability_status: req.availabilityStatus,
    quoted_fare: req.quotedFare ?? null,
    admin_note: req.adminNote ?? null,
    status: req.status,
    booking_ref: req.bookingRef ?? null,
    history: req.history,
    created_at: req.createdAt,
    updated_at: req.updatedAt,
  };
}

async function saveVehicleRequest(req: CustomVehicleRequest): Promise<void> {
  const local = loadLocalStore();
  local.requests[req.id] = req;
  persistLocalStore(local);

  try {
    const dbClient = supabaseAdmin || supabase;
    await dbClient.from("custom_vehicle_requests").upsert(mapRequestToDbRow(req), {
      onConflict: "request_ref",
    });
  } catch {
    // fallback already saved
  }
}

export interface CreateVehicleRequestInput {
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
}

export async function createVehicleRequest(
  input: CreateVehicleRequestInput
): Promise<CustomVehicleRequest> {
  const nowIso = new Date().toISOString();
  const id = `CVR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const budgetVal =
    input.preferredBudget !== null &&
    input.preferredBudget !== undefined &&
    Number.isFinite(Number(input.preferredBudget)) &&
    Number(input.preferredBudget) > 0
      ? roundCurrency(Number(input.preferredBudget))
      : null;

  const record: CustomVehicleRequest = {
    id,
    preferredVehicle: input.preferredVehicle.trim(),
    passengers: Math.max(1, Math.min(20, Number(input.passengers) || 1)),
    pickup: input.pickup.trim(),
    dropoff: input.dropoff.trim(),
    date: input.date.trim(),
    time: input.time.trim(),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    additionalRequirements: input.additionalRequirements?.trim() || null,
    preferredBudget: budgetVal,
    availabilityStatus: "Pending Check",
    quotedFare: null,
    adminNote: null,
    status: "Pending Review",
    bookingRef: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    history: [
      {
        timestamp: nowIso,
        action: "request_submitted",
        actor: "customer",
        status: "Pending Review",
        note: `Requested ${input.preferredVehicle.trim()} for ${Math.max(1, Number(input.passengers) || 1)} passenger(s). Subject to availability and personalized quotation.`,
      },
    ],
  };

  await saveVehicleRequest(record);
  return record;
}

export async function getVehicleRequestById(id: string): Promise<CustomVehicleRequest | null> {
  const local = loadLocalStore();
  let found: CustomVehicleRequest | null = local.requests[id] || null;

  try {
    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("custom_vehicle_requests")
      .select("*")
      .eq("request_ref", id)
      .single();
    if (!error && data) {
      found = mapDbRowToRequest(data as Record<string, unknown>);
      local.requests[found.id] = found;
      persistLocalStore(local);
    }
  } catch {
    // use local fallback
  }

  return found;
}

export async function listVehicleRequests(): Promise<CustomVehicleRequest[]> {
  const local = loadLocalStore();
  const map = new Map<string, CustomVehicleRequest>(Object.entries(local.requests));

  try {
    const dbClient = supabaseAdmin || supabase;
    const { data, error } = await dbClient
      .from("custom_vehicle_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const mapped = mapDbRowToRequest(row as Record<string, unknown>);
        map.set(mapped.id, mapped);
      }
    }
  } catch {
    // fallback to local
  }

  return Array.from(map.values()).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export type AdminVehicleRequestAction =
  | "confirm_availability"
  | "quote"
  | "approve"
  | "decline"
  | "convert_to_booking";

export async function updateVehicleRequest(params: {
  id: string;
  action: AdminVehicleRequestAction;
  availabilityStatus?: VehicleAvailabilityStatus;
  quotedFare?: number;
  note?: string;
  bookingRef?: string;
}): Promise<{ success: boolean; request?: CustomVehicleRequest; error?: string; statusCode?: number }> {
  const existing = await getVehicleRequestById(params.id);
  if (!existing) {
    return { success: false, error: "Custom vehicle request not found.", statusCode: 404 };
  }

  if (existing.status === "Converted to Booking") {
    return {
      success: false,
      error: `Request ${existing.id} has already been converted to booking ${existing.bookingRef}.`,
      request: existing,
      statusCode: 409,
    };
  }

  const nowIso = new Date().toISOString();

  if (params.action === "confirm_availability") {
    const nextAvail: VehicleAvailabilityStatus =
      params.availabilityStatus === "Unavailable" ? "Unavailable" : "Available";
    const updated: CustomVehicleRequest = {
      ...existing,
      availabilityStatus: nextAvail,
      adminNote: params.note?.trim() || existing.adminNote,
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "availability_checked",
          actor: "admin",
          status: existing.status,
          note: `Availability marked as ${nextAvail}.${params.note?.trim() ? ` ${params.note.trim()}` : ""}`,
        },
      ],
    };
    await saveVehicleRequest(updated);
    return { success: true, request: updated };
  }

  if (params.action === "quote") {
    const fare = Number(params.quotedFare);
    if (!Number.isFinite(fare) || fare <= 0) {
      return { success: false, error: "Please enter a valid custom quotation amount in CAD.", statusCode: 400 };
    }
    const normalizedFare = roundCurrency(fare);
    const updated: CustomVehicleRequest = {
      ...existing,
      availabilityStatus: "Available",
      quotedFare: normalizedFare,
      adminNote: params.note?.trim() || `Personalized quote of $${normalizedFare.toFixed(2)} CAD sent.`,
      status: "Quoted",
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "custom_quote_sent",
          actor: "admin",
          status: "Quoted",
          note: `Quoted $${normalizedFare.toFixed(2)} CAD for ${existing.preferredVehicle}.${params.note?.trim() ? ` ${params.note.trim()}` : ""}`,
        },
      ],
    };
    await saveVehicleRequest(updated);
    return { success: true, request: updated };
  }

  if (params.action === "approve") {
    const fare =
      params.quotedFare !== undefined && Number.isFinite(Number(params.quotedFare)) && Number(params.quotedFare) > 0
        ? roundCurrency(Number(params.quotedFare))
        : existing.quotedFare;
    const updated: CustomVehicleRequest = {
      ...existing,
      availabilityStatus: "Available",
      quotedFare: fare ?? null,
      adminNote: params.note?.trim() || existing.adminNote || "Custom vehicle request approved.",
      status: "Approved",
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "request_approved",
          actor: "admin",
          status: "Approved",
          note: fare
            ? `Approved at custom quote $${fare.toFixed(2)} CAD.`
            : "Approved pending final itinerary confirmation.",
        },
      ],
    };
    await saveVehicleRequest(updated);
    return { success: true, request: updated };
  }

  if (params.action === "decline") {
    const updated: CustomVehicleRequest = {
      ...existing,
      availabilityStatus: params.availabilityStatus || existing.availabilityStatus,
      adminNote: params.note?.trim() || "Requested vehicle is unavailable for the selected date/time.",
      status: "Declined",
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "request_declined",
          actor: "admin",
          status: "Declined",
          note: params.note?.trim() || "Request declined by dispatch.",
        },
      ],
    };
    await saveVehicleRequest(updated);
    return { success: true, request: updated };
  }

  if (params.action === "convert_to_booking") {
    const fare =
      params.quotedFare !== undefined && Number.isFinite(Number(params.quotedFare)) && Number(params.quotedFare) > 0
        ? roundCurrency(Number(params.quotedFare))
        : existing.quotedFare;

    if (!fare || fare <= 0) {
      return {
        success: false,
        error: "A confirmed custom quotation amount (CAD) is required before converting to a booking.",
        statusCode: 400,
      };
    }

    const bookingRef = params.bookingRef || `R12-${Math.floor(100000 + Math.random() * 900000)}`;
    const updated: CustomVehicleRequest = {
      ...existing,
      availabilityStatus: "Available",
      quotedFare: fare,
      status: "Converted to Booking",
      bookingRef,
      adminNote: params.note?.trim() || `Converted to confirmed booking ${bookingRef}.`,
      updatedAt: nowIso,
      history: [
        ...existing.history,
        {
          timestamp: nowIso,
          action: "converted_to_booking",
          actor: "admin",
          status: "Converted to Booking",
          note: `Converted to confirmed booking ${bookingRef} at $${fare.toFixed(2)} CAD.`,
        },
      ],
    };
    await saveVehicleRequest(updated);
    return { success: true, request: updated };
  }

  return { success: false, error: "Unsupported action.", statusCode: 400 };
}
