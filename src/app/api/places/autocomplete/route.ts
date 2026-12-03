import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  fetchWithTimeoutAndRetry,
  getClientIp,
  recordApiUsage,
} from "@/lib/rateLimit";

interface PlacePrediction {
  placeId: string;
  text?: { text?: string };
  structuredFormat?: {
    mainText?: { text?: string };
    secondaryText?: { text?: string };
  };
  types?: string[];
}

interface AutocompleteSuggestionItem {
  placePrediction?: PlacePrediction;
}

interface AutocompleteApiResponse {
  suggestions?: AutocompleteSuggestionItem[];
}

// Greater Toronto Area soft location bias (50 km radius around Downtown Toronto)
// Uses locationBias (NOT locationRestriction) so Ontario & Canada postal codes,
// airports, and intercity addresses outside 50 km still resolve accurately.
const GTA_LOCATION_BIAS = {
  circle: {
    center: {
      latitude: 43.6532,
      longitude: -79.3832,
    },
    radius: 50000.0,
  },
};

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit("places_autocomplete", ip, 90, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          suggestions: [],
          error: "Too many address search requests. Please pause a moment and try again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawInput = typeof body?.input === "string" ? body.input.trim() : "";
    const sessionToken =
      typeof body?.sessionToken === "string" && body.sessionToken.trim().length >= 8
        ? body.sessionToken.trim().slice(0, 128)
        : undefined;

    if (rawInput.length < 2) {
      return NextResponse.json({ success: true, suggestions: [] });
    }

    if (rawInput.length > 200) {
      return NextResponse.json(
        {
          success: false,
          suggestions: [],
          error: "Address query is too long. Please shorten your search.",
        },
        { status: 400 }
      );
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ||
      process.env.GOOGLE_MAPS_SERVER_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      recordApiUsage("google_places_autocomplete", "error");
      return NextResponse.json(
        {
          success: false,
          suggestions: [],
          error: "Address search service is temporarily unavailable (missing Google Places API configuration).",
        },
        { status: 500 }
      );
    }

    const requestBody: Record<string, unknown> = {
      input: rawInput,
      includedRegionCodes: ["ca"],
      locationBias: GTA_LOCATION_BIAS,
      languageCode: "en",
    };

    if (sessionToken) {
      requestBody.sessionToken = sessionToken;
    }

    const response = await fetchWithTimeoutAndRetry(
      "https://places.googleapis.com/v1/places:autocomplete",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text,suggestions.placePrediction.types",
        },
        body: JSON.stringify(requestBody),
      },
      { timeoutMs: 8000, retries: 1 }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error("Google Places Autocomplete API error:", response.status, errText.slice(0, 400));
      recordApiUsage("google_places_autocomplete", "error");

      const status = response.status === 429 ? 429 : 502;
      return NextResponse.json(
        {
          success: false,
          suggestions: [],
          error:
            response.status === 403
              ? "Address autocomplete could not be authorized. Please type your full Canadian street address or select a popular location."
              : "Live address suggestions are temporarily unavailable. You can still enter your full address directly.",
        },
        { status }
      );
    }

    const data = (await response.json()) as AutocompleteApiResponse;
    recordApiUsage("google_places_autocomplete", "ok");

    const suggestions = (data.suggestions || [])
      .filter(
        (s): s is { placePrediction: PlacePrediction } => Boolean(s.placePrediction?.placeId)
      )
      .map((s) => {
        const p = s.placePrediction;
        return {
          placeId: p.placeId,
          mainText: p.structuredFormat?.mainText?.text || p.text?.text || "",
          secondaryText: p.structuredFormat?.secondaryText?.text || "",
          fullText: p.text?.text || p.structuredFormat?.mainText?.text || "",
          types: p.types || [],
        };
      });

    return NextResponse.json({
      success: true,
      suggestions,
    });
  } catch (err: unknown) {
    console.error("Error in autocomplete handler:", err);
    recordApiUsage("google_places_autocomplete", "error");
    return NextResponse.json(
      {
        success: false,
        suggestions: [],
        error: "Address lookup timed out. Please retry or enter your complete address.",
      },
      { status: 503 }
    );
  }
}
