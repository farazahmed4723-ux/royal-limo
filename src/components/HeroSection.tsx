"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Shield,
  Clock,
  ArrowRight,
  Car,
  Phone,
  ArrowDownUp,
  Sparkles,
  MessageCircle,
  Star,
  Luggage,
  Plane,
} from "lucide-react";
import { BookingData } from "./BookingWidget";
import FirstRidePromoBanner from "./FirstRidePromoBanner";
import AddressAutocompleteInput, { SelectedPlacePayload } from "./AddressAutocompleteInput";

interface HeroSectionProps {
  onFindRide?: (data: BookingData) => void;
}

export default function HeroSection({ onFindRide }: HeroSectionProps) {
  // Rotating service highlights
  const services = [
    "Airport Transfers (YYZ / YTZ)",
    "Corporate & Executive Travel",
    "VIP Private Jet Chauffeur",
    "Prestige Events & Galas",
    "Executive Roadshows",
  ];
  const [currentServiceIndex, setCurrentServiceIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentServiceIndex((prev) => (prev + 1) % services.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [services.length]);

  // Quick Booking Bar State
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [pickupMeta, setPickupMeta] = useState<SelectedPlacePayload | null>(null);
  const [dropoffMeta, setDropoffMeta] = useState<SelectedPlacePayload | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [vehicle, setVehicle] = useState("Black SUV");
  const [isLocating, setIsLocating] = useState(false);
  const [heroFormError, setHeroFormError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setDate(tomorrow.toISOString().split("T")[0]);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Vehicle highlight in Hero Showcase
  const heroFleetLabel = "Black SUV • Black";

  const handleSwap = () => {
    const temp = pickup;
    const tempMeta = pickupMeta;
    setPickup(dropoff);
    setPickupMeta(dropoffMeta);
    setDropoff(temp);
    setDropoffMeta(tempMeta);
  };

  const handleGetLocation = (type: "pickup" | "dropoff") => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coordsObj = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          const res = await fetch(
            `/api/places/reverse-geocode?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`
          );
          const data = await res.json();
          const addr =
            data.address || `GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`;
          if (type === "pickup") {
            setPickup(addr);
            setPickupMeta({ address: addr, ...coordsObj });
          } else {
            setDropoff(addr);
            setDropoffMeta({ address: addr, ...coordsObj });
          }
        } catch {
          const fallback = `GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`;
          if (type === "pickup") {
            setPickup(fallback);
            setPickupMeta({ address: fallback, ...coordsObj });
          } else {
            setDropoff(fallback);
            setDropoffMeta({ address: fallback, ...coordsObj });
          }
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        console.warn("Geolocation error:", err.message);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickup.trim() || !dropoff.trim()) {
      setHeroFormError("Please enter both pickup and drop-off locations to calculate your flat rate.");
      return;
    }
    setHeroFormError(null);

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
      passengers: 3,
      luggage: 3,
      serviceType: "One-Way Transfer",
    };

    if (onFindRide) {
      onFindRide(bookingPayload);
    } else {
      const el = document.getElementById("booking-quote-engine");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="hero-section" className="relative pt-24 sm:pt-28 lg:pt-32 pb-8 lg:pb-12 overflow-x-clip flex flex-col justify-between">
      {/* Optimized Hero Background: Black SUV & Private Jet on Airport Runway */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/royal12/hero-suburban-jet.jpg"
          alt="Mississauga airport limo and Pearson airport black SUV — Toronto limo service by Royal Twelve Limo"
          fill
          priority
          sizes="100vw"
          quality={82}
          className="object-cover object-center lg:object-bottom"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#030712]/90 via-[#051124]/65 to-[#02050C]/95 pointer-events-none" />
      </div>

      {/* FIRST-RIDE 10% OFF WELCOME PROMO BANNER (Desktop/Tablet) */}
      <FirstRidePromoBanner />

      {/* BALANCED MOBILE-FIRST & 2-COLUMN DESKTOP HERO */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-1 sm:pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* LEFT COLUMN: Headline, CA$85 + ROYAL10 + 45 Min Wait Offer, Call & WhatsApp CTAs */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4 text-left">
            {/* Compact Location Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#06101E]/95 border border-[#F5A623]/60 text-[10px] sm:text-[11px] font-bold text-[#F5A623] tracking-wider uppercase shadow-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623] animate-pulse flex-shrink-0" />
              <span>Mississauga • Toronto • GTA • Pearson (YYZ)</span>
            </div>

            {/* Grand Headline (H1 — crisp at 390px mobile without awkward wrapping) */}
            <h1 className="font-display text-[26px] sm:text-4xl lg:text-5xl xl:text-[54px] font-black tracking-tight text-white leading-[1.1] drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
              Limo Service Mississauga &amp; Toronto –{" "}
              <span className="gold-gradient-text drop-shadow-[0_2px_24px_rgba(245,166,35,0.6)]">
                Royal Twelve Limo
              </span>
            </h1>

            {/* Dynamic Rotating Service Line (Compact on mobile) */}
            <div className="flex flex-wrap items-center gap-2 text-sm sm:text-lg lg:text-xl font-semibold text-white">
              <span className="text-[#CBD5E1] font-normal">24/7 Black SUV for</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#F5A623]/20 border border-[#F5A623]/60 text-[#F5A623] font-extrabold tracking-wide backdrop-blur-md">
                {services[currentServiceIndex]}
              </span>
            </div>

            {/* Highlighted CA$85 + ROYAL10 + 45 Min Free Wait Offer Banner (Visible above fold on 390px!) */}
            <div className="rounded-2xl bg-[#06101E]/92 border border-[#F5A623]/70 px-3.5 py-3 sm:px-5 sm:py-4 backdrop-blur-md shadow-xl shadow-black/80 space-y-1.5">
              <p className="text-[13px] sm:text-base font-extrabold text-[#F5A623] leading-snug">
                Mississauga to Pearson Airport (YYZ) from{" "}
                <span className="whitespace-nowrap">CA$85</span> +{" "}
                <span className="whitespace-nowrap">10% off</span> your first ride (ROYAL10) —{" "}
                <span className="whitespace-nowrap">6&nbsp;passengers,</span> one flat price.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-semibold text-emerald-400">
                <span className="inline-flex items-center gap-1">
                  <Plane className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>45 minutes free wait time on airport arrivals</span>
                </span>
                <span className="text-white/30 hidden sm:inline">•</span>
                <a
                  href="https://g.page/r/CQYyYgEgZId3EBM/review"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-white hover:text-[#F5A623] transition-colors"
                >
                  <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623] flex-shrink-0" />
                  <span className="font-bold">5.0 rating on Google</span>
                </a>
              </div>
              <p className="text-[10.5px] sm:text-[11px] text-[#CBD5E1] leading-relaxed">
                Starting fare is for nearby/base-area Mississauga pickups (within 18&nbsp;km). Final flat rate is confirmed by pickup area before you book; farther areas are charged extra. No surge pricing.
              </p>
            </div>

            {/* Above-the-fold Call, WhatsApp & Book CTAs (44px+ tap targets) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 pt-0.5">
              <a
                href="tel:+14372149283"
                className="min-h-[46px] px-3.5 sm:px-5 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-[#F5A623] via-[#FFB733] to-[#E5982A] text-black inline-flex items-center justify-center gap-1.5 sm:gap-2 shadow-xl shadow-[#F5A623]/35 hover:brightness-110 active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Phone className="w-4 h-4 text-black flex-shrink-0" />
                <span>Call (437) 214-9283</span>
              </a>

              <a
                href="https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20would%20like%20an%20immediate%20flat-rate%20quote."
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] px-3.5 sm:px-5 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-emerald-900/40 active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <MessageCircle className="w-4 h-4 flex-shrink-0" />
                <span>WhatsApp 24/7</span>
              </a>

              <a
                href="#booking-quote-engine"
                className="col-span-2 sm:col-span-1 min-h-[44px] px-5 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider bg-black/80 hover:bg-black border border-[#F5A623]/80 text-white hover:text-[#F5A623] inline-flex items-center justify-center gap-2 backdrop-blur-md shadow-md active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
              >
                <span>Instant Flat Rate Calculator</span>
                <ArrowRight className="w-4 h-4 text-[#F5A623]" />
              </a>
            </div>

            {/* Compact Above-the-Fold Trust Strip */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-semibold text-[#E2E8F0]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>45 min free wait</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Plane className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>Live flight tracking</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Luggage className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>Up to 6&nbsp;pax / 6&nbsp;suitcases</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>Founded by Syed Kamran Ali</span>
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN (Desktop 1440px balanced card / Mobile right below fold): Instant Quick-Booking Card */}
          <div className="lg:col-span-5" id="booking-bar">
            <div
              id="hero-booking-console"
              className="booking-console-container rounded-2xl sm:rounded-3xl bg-[#06101E]/95 border border-[#F5A623]/40 backdrop-blur-xl p-4 sm:p-5 shadow-2xl shadow-black/95 ring-1 ring-white/10"
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#F5A623]/20">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    Get Your Flat Rate
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    Code <strong className="text-[#F5A623]">ROYAL10</strong> (10% off) auto-applied
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>24/7 Live</span>
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                {/* 1. Pickup Location */}
                <div className="relative">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#F5A623] mb-1">
                    Pickup Location
                  </label>
                  <AddressAutocompleteInput
                    value={pickup}
                    onChangeText={(val) => {
                      setPickup(val);
                      setPickupMeta(null);
                      setHeroFormError(null);
                    }}
                    onSelectPlace={(place) => {
                      setPickup(place.address);
                      setPickupMeta(place);
                      setHeroFormError(null);
                    }}
                    placeholder="Airport, Hotel, or Street Address"
                    required
                    iconColorClassName="text-[#F5A623]"
                    showGpsButton
                    isLocating={isLocating}
                    onRequestGps={() => handleGetLocation("pickup")}
                    inputClassName="booking-input w-full min-h-[44px] bg-[#0A1628] border border-[#F5A623]/30 focus:border-[#F5A623] rounded-xl pl-9 pr-14 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#F5A623] transition-all"
                    ariaLabel="Pickup Location"
                  />
                </div>

                {/* Swap Button */}
                <div className="flex justify-center -my-1.5 relative z-10">
                  <button
                    type="button"
                    onClick={handleSwap}
                    aria-label="Swap Pickup and Drop-off"
                    className="booking-swap-btn w-8 h-8 rounded-full bg-[#0A1628] border border-[#F5A623]/40 text-[#F5A623] hover:bg-[#F5A623] hover:text-black flex items-center justify-center transition-all cursor-pointer shadow-md"
                    title="Swap Pickup & Drop-off"
                  >
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 2. Drop-off Location */}
                <div className="relative">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#F5A623] mb-1">
                    Drop-off Location
                  </label>
                  <AddressAutocompleteInput
                    value={dropoff}
                    onChangeText={(val) => {
                      setDropoff(val);
                      setDropoffMeta(null);
                      setHeroFormError(null);
                    }}
                    onSelectPlace={(place) => {
                      setDropoff(place.address);
                      setDropoffMeta(place);
                      setHeroFormError(null);
                    }}
                    placeholder="Pearson Airport (YYZ), Hotel, or Address"
                    required
                    iconColorClassName="text-[#F5A623]"
                    showGpsButton
                    isLocating={isLocating}
                    onRequestGps={() => handleGetLocation("dropoff")}
                    inputClassName="booking-input w-full min-h-[44px] bg-[#0A1628] border border-[#F5A623]/30 focus:border-[#F5A623] rounded-xl pl-9 pr-14 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#F5A623] transition-all"
                    ariaLabel="Drop-off Location"
                  />
                </div>

                {/* Date, Time & Vehicle */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="hero-date" className="block text-[10px] font-semibold uppercase text-[#94A3B8] mb-1">
                      Date
                    </label>
                    <input
                      id="hero-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="booking-date-input w-full min-h-[44px] rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F5A623] cursor-pointer"
                    />
                  </div>
                  <div>
                    <label htmlFor="hero-time" className="block text-[10px] font-semibold uppercase text-[#94A3B8] mb-1">
                      Time
                    </label>
                    <input
                      id="hero-time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="booking-time-input w-full min-h-[44px] rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#F5A623] cursor-pointer"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="hero-vehicle" className="block text-[10px] font-semibold uppercase text-[#94A3B8] mb-1">
                      Vehicle
                    </label>
                    <select
                      id="hero-vehicle"
                      value={vehicle}
                      onChange={(e) => setVehicle(e.target.value)}
                      className="booking-vehicle-select w-full min-h-[44px] rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#F5A623] cursor-pointer"
                    >
                      <option value="Black SUV">Black SUV (6 pax)</option>
                      <option value="Black">Black (4 pax)</option>
                    </select>
                  </div>
                </div>

                {heroFormError && (
                  <p role="alert" className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                    {heroFormError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider gold-button inline-flex items-center justify-center gap-2 shadow-xl shadow-[#F5A623]/30 hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Calculate Flat Rate &amp; Reserve</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE SHOWCASE WINDOW: Uncropped panoramic view of Jet + Black SUV */}
      <div className="relative z-10 w-full px-4 mt-5 block lg:hidden">
        <div className="relative aspect-[2.33/1] w-full rounded-2xl overflow-hidden border border-[#F5A623]/30 shadow-2xl shadow-black/80 ring-1 ring-white/10">
          <Image
            src="/images/royal12/hero-suburban-jet.jpg"
            alt="Pearson airport black SUV and Mississauga airport limo — Toronto limo service"
            fill
            sizes="100vw"
            quality={80}
            className="object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/75 border border-[#38BDF8]/30 text-[9px] font-bold text-[#38BDF8] uppercase tracking-wider">
            <Sparkles className="w-2.5 h-2.5 text-[#38BDF8]" />
            <span>Private Jet &amp; YYZ</span>
          </div>
          <div className="absolute bottom-2 right-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/75 border border-[#F5A623]/40 text-[9px] font-bold text-[#F5A623] uppercase tracking-wider">
            <Car className="w-2.5 h-2.5 text-[#F5A623]" />
            <span>{heroFleetLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
