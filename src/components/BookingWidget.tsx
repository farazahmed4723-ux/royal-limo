"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  Clock,
  Car,
  Users,
  Briefcase,
  ArrowDownUp,
  Navigation,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import AddressAutocompleteInput, { SelectedPlacePayload } from "./AddressAutocompleteInput";

interface BookingWidgetProps {
  onFindRide?: (data: BookingData) => void;
}

export interface BookingData {
  pickup: string;
  dropoff: string;
  pickupPlaceId?: string;
  dropoffPlaceId?: string;
  pickupLatLng?: { lat: number; lng: number };
  dropoffLatLng?: { lat: number; lng: number };
  date: string;
  time: string;
  vehicle: string;
  passengers: number;
  luggage: number;
  serviceType: string;
}

export default function BookingWidget({ onFindRide }: BookingWidgetProps) {
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [pickupMeta, setPickupMeta] = useState<SelectedPlacePayload | null>(null);
  const [dropoffMeta, setDropoffMeta] = useState<SelectedPlacePayload | null>(null);
  const [date, setDate] = useState("");
  const [minDate, setMinDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [vehicle, setVehicle] = useState<"Black SUV" | "Black">("Black SUV");
  const [passengers, setPassengers] = useState(2);
  const [luggage, setLuggage] = useState(2);
  const serviceType = "One-Way Transfer";
  const [isLocating, setIsLocating] = useState(false);

  // Set default and min date asynchronously to satisfy React hooks & Next.js 16 prerender
  useEffect(() => {
    const timer = setTimeout(() => {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      setMinDate(todayStr);

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setDate(tomorrow.toISOString().split("T")[0]);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSwap = () => {
    const temp = pickup;
    const tempMeta = pickupMeta;
    setPickup(dropoff);
    setPickupMeta(dropoffMeta);
    setDropoff(temp);
    setDropoffMeta(tempMeta);
  };

  const handleGetLocation = (target: "pickup" | "dropoff") => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coordsObj = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        try {
          const res = await fetch(
            `/api/places/reverse-geocode?lat=${position.coords.latitude}&lng=${position.coords.longitude}`
          );
          const data = await res.json();
          const addr =
            data.address ||
            `Current Location (${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}) — GTA`;
          if (target === "pickup") {
            setPickup(addr);
            setPickupMeta({ address: addr, ...coordsObj });
          } else {
            setDropoff(addr);
            setDropoffMeta({ address: addr, ...coordsObj });
          }
        } catch {
          const coords = `Current Location (${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}) — GTA`;
          if (target === "pickup") {
            setPickup(coords);
            setPickupMeta({ address: coords, ...coordsObj });
          } else {
            setDropoff(coords);
            setDropoffMeta({ address: coords, ...coordsObj });
          }
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        alert("Unable to retrieve location. Please type your street address.");
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickup.trim()) {
      alert("Please enter a pickup location.");
      return;
    }
    if (!dropoff.trim()) {
      alert("Please enter a destination location.");
      return;
    }

    const bookingPayload: BookingData = {
      pickup,
      dropoff,
      pickupPlaceId: pickupMeta?.placeId,
      dropoffPlaceId: dropoffMeta?.placeId,
      pickupLatLng:
        typeof pickupMeta?.lat === "number" && typeof pickupMeta?.lng === "number"
          ? { lat: pickupMeta.lat, lng: pickupMeta.lng }
          : undefined,
      dropoffLatLng:
        typeof dropoffMeta?.lat === "number" && typeof dropoffMeta?.lng === "number"
          ? { lat: dropoffMeta.lat, lng: dropoffMeta.lng }
          : undefined,
      date,
      time,
      vehicle,
      passengers,
      luggage,
      serviceType,
    };

    try {
      sessionStorage.setItem("royal12_trip_draft", JSON.stringify(bookingPayload));
    } catch (e) {
      console.warn("Could not save trip draft:", e);
    }

    if (onFindRide) {
      onFindRide(bookingPayload);
    } else {
      const bookingSection = document.getElementById("booking-quote-engine");
      if (bookingSection) {
        bookingSection.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <div className="relative w-full max-w-xl mx-auto rounded-3xl p-[1px] bg-gradient-to-b from-[var(--border-subtle)] via-[var(--border-subtle)]/50 to-[var(--bg-secondary)] shadow-2xl shadow-black/40">
      <div className="relative rounded-[23px] bg-[var(--bg-card)]/95 backdrop-blur-2xl p-6 sm:p-7 text-[var(--text-primary)] border border-[var(--border-subtle)]">
        {/* Top Header Card */}
        <div className="flex items-center justify-between pb-5 border-b border-[var(--border-subtle)]">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Book Your Ride
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Available Now
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Fast, easy — guaranteed flat rates & no hidden fees
            </p>
          </div>
          <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--accent-gold)]">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Pickup Location */}
          <div className="relative">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)] mb-1.5">
              Pickup Location
            </label>
            <AddressAutocompleteInput
              value={pickup}
              onChangeText={(val) => {
                setPickup(val);
                setPickupMeta(null);
              }}
              onSelectPlace={(place) => {
                setPickup(place.address);
                setPickupMeta(place);
              }}
              placeholder="Airport, Hotel, Postal Code or Street Address"
              required
              iconColorClassName="text-emerald-500"
              inputClassName="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-11 pr-9 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)] transition-all"
              ariaLabel="Pickup Location"
            />
            <div className="flex items-center justify-between mt-1 px-1">
              <button
                type="button"
                onClick={() => handleGetLocation("pickup")}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-gold)] hover:text-[var(--accent-gold-hover)] transition-colors focus:outline-none cursor-pointer"
              >
                <Navigation className="w-3 h-3 text-[var(--accent-gold)]" />
                <span>Use My Current Location (Verified GPS)</span>
              </button>
            </div>
          </div>

          {/* Swap Button Divider */}
          <div className="relative flex justify-center -my-2 z-10">
            <button
              type="button"
              onClick={handleSwap}
              className="w-8 h-8 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-black flex items-center justify-center shadow-lg transition-transform hover:rotate-180 duration-300 cursor-pointer"
              title="Swap Pickup & Dropoff"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Drop Location */}
          <div className="relative">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)] mb-1.5">
              Drop Location
            </label>
            <AddressAutocompleteInput
              value={dropoff}
              onChangeText={(val) => {
                setDropoff(val);
                setDropoffMeta(null);
              }}
              onSelectPlace={(place) => {
                setDropoff(place.address);
                setDropoffMeta(place);
              }}
              placeholder="Airport, Hotel, Postal Code or Street Address"
              required
              iconColorClassName="text-[var(--accent-gold)]"
              inputClassName="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-11 pr-9 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)] transition-all"
              ariaLabel="Drop Location"
            />
            <div className="flex items-center justify-between mt-1 px-1">
              <button
                type="button"
                onClick={() => handleGetLocation("dropoff")}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-gold)] hover:text-[var(--accent-gold-hover)] transition-colors focus:outline-none cursor-pointer"
              >
                <Navigation className="w-3 h-3 text-[var(--accent-gold)]" />
                <span>Use My Current Location (Verified GPS)</span>
              </button>
            </div>
          </div>

          {/* Date & Time Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Date
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[var(--accent-gold)]">
                  <Calendar className="w-4 h-4" />
                </div>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={minDate || undefined}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-9 pr-2.5 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Time
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[var(--accent-gold)]">
                  <Clock className="w-4 h-4" />
                </div>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-9 pr-2.5 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* Vehicle Options: Black SUV & Black */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Select Vehicle
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(["Black SUV", "Black"] as const).map((option) => {
                const isSelected = vehicle === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setVehicle(option);
                      if (option === "Black" && passengers > 4) {
                        setPassengers(4);
                      }
                    }}
                    className={`rounded-xl px-3 py-2.5 sm:px-3.5 border flex items-center justify-between gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[var(--bg-secondary)] border-[var(--accent-gold)] ring-1 ring-[var(--accent-gold)]/70"
                        : "bg-[var(--bg-secondary)]/60 border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Car className="w-4 h-4 text-[var(--accent-gold)] flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] whitespace-nowrap">
                        {option}
                      </span>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)] space-y-2">
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Looking for a different vehicle? Contact us with your requirements, and we&rsquo;ll do our best to arrange your preferred vehicle, subject to availability.
              </p>
              <a
                href={`https://wa.me/14372149283?text=${encodeURIComponent(
                  `Hello Royal Twelve Limo, I am looking for a different vehicle.${pickup ? ` Pickup: ${pickup}.` : ""}${dropoff ? ` Drop-off: ${dropoff}.` : ""}${date ? ` Date: ${date} ${time}.` : ""}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full sm:w-auto px-3.5 py-1.5 rounded-lg text-[11px] font-semibold gold-button-outline"
              >
                Request Another Vehicle
              </a>
            </div>
          </div>

          {/* Passengers & Luggage */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Passengers (Max {vehicle === "Black" ? 4 : 6})
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[var(--accent-gold)]">
                  <Users className="w-4 h-4" />
                </div>
                <select
                  value={Math.min(passengers, vehicle === "Black" ? 4 : 6)}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-9 pr-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-all"
                >
                  {Array.from({ length: vehicle === "Black" ? 4 : 6 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num} {num === 1 ? "Passenger" : "Passengers"}
                      {num === (vehicle === "Black" ? 4 : 6) ? " (Max)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Luggage
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[var(--accent-gold)]">
                  <Briefcase className="w-4 h-4" />
                </div>
                <select
                  value={luggage}
                  onChange={(e) => setLuggage(Number(e.target.value))}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-9 pr-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-all"
                >
                  <option value={1}>1 Bag</option>
                  <option value={2}>2 Bags</option>
                  <option value={3}>3 Bags</option>
                  <option value={4}>4 Bags</option>
                  <option value={5}>5 Bags</option>
                  <option value={6}>6 Bags</option>
                </select>
              </div>
            </div>
          </div>

          {/* Submit CTA Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-4 rounded-xl text-center text-sm font-bold tracking-wider uppercase gold-button flex items-center justify-center gap-2 group shadow-xl shadow-[#D4AF63]/30 cursor-pointer"
            >
              <span>Find My Ride</span>
              <span className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </button>
          </div>

          {/* Guarantee & Cancellation Policy Footer Note */}
          <div className="pt-2 text-center border-t border-[var(--border-subtle)]">
            <p className="text-[11px] text-[var(--text-secondary)] flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0" />
              <span>
                24/7 Dispatch • Free cancellation up to 24 hours prior to pickup (30% fee within 24h; 70% refunded)
              </span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
