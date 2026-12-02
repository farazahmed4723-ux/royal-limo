import { NextRequest, NextResponse } from "next/server";
import { getPricingConfig } from "@/lib/offerStore";
import {
  calculateStandardFare,
  calculateFareBreakdown,
  normalizeVehicleCategory,
} from "@/lib/pricing";
import { signRouteQuote } from "@/lib/fareSecurity";

export async function POST(req: NextRequest) {
  let reqOrigin = "Toronto / GTA Pickup";
  let reqDestination = "Destination";

  try {
    const body = await req.json();
    const origin = typeof body?.origin === "string" ? body.origin.trim() : "";
    const destination = typeof body?.destination === "string" ? body.destination.trim() : "";
    const vehicleCategory = normalizeVehicleCategory(body?.vehicle);
    reqOrigin = origin || reqOrigin;
    reqDestination = destination || reqDestination;

    if (!origin || !destination) {
      return NextResponse.json(
        { success: false, error: "Origin and Destination addresses are required." },
        { status: 400 }
      );
    }

    const config = await getPricingConfig();

    const apiKey =
      process.env.GOOGLE_MAPS_SERVER_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "Google Maps API key not configured." },
        { status: 500 }
      );
    }

    // Call Google Routes API for actual driving distance and traffic-aware duration
    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.description",
        },
        body: JSON.stringify({
          origin: { address: origin },
          destination: { address: destination },
          travelMode: "DRIVE",
          routingPreference: "TRAFFIC_AWARE",
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error("Google Routes API Error:", errText);
      return NextResponse.json(
        {
          success: false,
          error: "Could not calculate driving route between specified locations.",
          requiresCustomQuote: true,
        },
        { status: 400 }
      );
    }

    const data = await response.json();
    const route = data.routes?.[0];

    if (!route || !route.distanceMeters) {
      return NextResponse.json({
        success: false,
        requiresCustomQuote: true,
        error: "No driving route found. Please contact dispatch for a custom quote.",
      });
    }

    const distanceMeters = route.distanceMeters;
    const distanceKm = Number((distanceMeters / 1000).toFixed(1));
    const durationSeconds = parseInt(String(route.duration || "1800s").replace("s", ""), 10) || 1800;
    const durationMin = Math.max(1, Math.round(durationSeconds / 60));
    const polyline = route.polyline?.encodedPolyline || "";

    // Central Vehicle Pricing Engine (reuses existing architecture):
    // - Black SUV: MAX(40, 18 + (DistanceKM * 3.00) + (DurationMinutes * 0.60))
    // - Black:     MAX(35, 12 + (DistanceKM * 2.30) + (DurationMinutes * 0.50))
    const calc = calculateStandardFare(distanceKm, durationMin, config, vehicleCategory);
    const blackSuvCalc = calculateStandardFare(distanceKm, durationMin, config, "Black SUV");
    const blackCalc = calculateStandardFare(distanceKm, durationMin, config, "Black");
    const breakdown = calculateFareBreakdown({
      standardFare: calc.standardFare,
      pickup: origin,
      dropoff: destination,
      config,
      vehicleCategory,
    });

    const routeQuoteToken = signRouteQuote({
      origin,
      destination,
      distanceKm: calc.distanceKm,
      durationMin: calc.durationMin,
      standardFare: calc.standardFare,
      issuedAt: Date.now(),
    });

    return NextResponse.json({
      success: true,
      origin,
      destination,
      vehicleCategory,
      distanceKm: calc.distanceKm,
      durationMin: calc.durationMin,
      polyline,
      baseFare: calc.standardFare,
      standardFare: calc.standardFare,
      fareCalculation: calc,
      faresByCategory: {
        "Black SUV": blackSuvCalc,
        Black: blackCalc,
      },
      airportFee: breakdown.airportFee,
      isAirportRoute: breakdown.isAirportRoute,
      hst: breakdown.hstTax,
      totalFare: breakdown.finalPayableTotal,
      routeQuoteToken,
      testingMode: config.testingMode,
      description: route.description || "Direct Highway Route",
    });
  } catch (err: unknown) {
    console.error("Route calculation error:", err);
    const config = await getPricingConfig();
    const fallbackKm = 28.5;
    const fallbackMin = 35;
    const calc = calculateStandardFare(fallbackKm, fallbackMin, config);
    const breakdown = calculateFareBreakdown({
      standardFare: calc.standardFare,
      pickup: reqOrigin,
      dropoff: reqDestination,
      config,
    });
    const routeQuoteToken = signRouteQuote({
      origin: reqOrigin,
      destination: reqDestination,
      distanceKm: calc.distanceKm,
      durationMin: calc.durationMin,
      standardFare: calc.standardFare,
      issuedAt: Date.now(),
    });

    return NextResponse.json({
      success: true,
      origin: reqOrigin,
      destination: reqDestination,
      distanceKm: calc.distanceKm,
      durationMin: calc.durationMin,
      polyline: "",
      baseFare: calc.standardFare,
      standardFare: calc.standardFare,
      fareCalculation: calc,
      airportFee: breakdown.airportFee,
      isAirportRoute: breakdown.isAirportRoute,
      hst: breakdown.hstTax,
      totalFare: breakdown.finalPayableTotal,
      routeQuoteToken,
      testingMode: config.testingMode,
      description: "GTA Highway Executive Route (Estimated)",
      isFallback: true,
    });
  }
}
