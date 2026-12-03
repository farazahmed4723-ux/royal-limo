import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  fetchWithTimeoutAndRetry,
  getClientIp,
  recordApiUsage,
} from "@/lib/rateLimit";

interface PlaceDetailsApiResponse {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  types?: string[];
}

const PLACE_ID_REGEX = /^[A-Za-z0-9_\-]{6,256}$/;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit("places_details", ip, 60, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many location detail lookups. Please wait a moment.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = await req.json().catch(() => ({}));
    const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
    const sessionToken =
      typeof body?.sessionToken === "string" && body.sessionToken.trim().length >= 8
        ? body.sessionToken.trim().slice(0, 128)
        : undefined;

    if (!placeId || !PLACE_ID_REGEX.test(placeId)) {
      return NextResponse.json(
        { success: false, error: "Valid placeId is required." },
        { status: 400 }
      );
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ||
      process.env.GOOGLE_MAPS_SERVER_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      recordApiUsage("google_places_details", "error");
      return NextResponse.json(
        { success: false, error: "Google Places API key is not configured." },
        { status: 500 }
      );
    }

    const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
    url.searchParams.set("languageCode", "en");
    if (sessionToken) {
      url.searchParams.set("sessionToken", sessionToken);
    }

    const response = await fetchWithTimeoutAndRetry(
      url.toString(),
      {
        method: "GET",
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "id,displayName,formattedAddress,location,types",
        },
      },
      { timeoutMs: 8000, retries: 1 }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error("Google Places Details API error:", response.status, errText.slice(0, 400));
      recordApiUsage("google_places_details", "error");
      return NextResponse.json(
        {
          success: false,
          error: "Could not resolve exact coordinates for the selected location.",
        },
        { status: 502 }
      );
    }

    const data = (await response.json()) as PlaceDetailsApiResponse;
    recordApiUsage("google_places_details", "ok");

    const lat = data.location?.latitude;
    const lng = data.location?.longitude;
    const formattedAddress = data.formattedAddress || data.displayName?.text || "";

    if (typeof lat !== "number" || typeof lng !== "number") {
      return NextResponse.json(
        {
          success: false,
          error: "Location coordinates were unavailable for this place.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      place: {
        placeId: data.id || placeId,
        displayName: data.displayName?.text || formattedAddress,
        formattedAddress,
        lat,
        lng,
        types: data.types || [],
      },
    });
  } catch (err: unknown) {
    console.error("Error in place details handler:", err);
    recordApiUsage("google_places_details", "error");
    return NextResponse.json(
      { success: false, error: "Location details lookup failed." },
      { status: 503 }
    );
  }
}
