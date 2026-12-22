"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Shield,
  Clock,
  MapPin,
  ArrowRight,
  Calendar,
  Car,
  Phone,
  ArrowDownUp,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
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
    if (!pickup || !dropoff) {
      alert("Please enter both pickup and drop-off locations.");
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
    <section id="hero-section" className="relative min-h-[90vh] lg:min-h-screen pt-28 sm:pt-32 lg:pt-36 pb-8 lg:pb-8 overflow-x-clip flex flex-col justify-between">
      {/* 4K Background Master: Suburban (Right) & Private Jet (Left) on Airport Runway */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/royal12/hero-suburban-jet.jpg"
          alt="Mississauga airport limo and Pearson airport black SUV — Toronto limo service by Royal Twelve Limo"
          fill
          priority
          sizes="100vw"
          quality={100}
          unoptimized
          className="object-cover object-bottom"
        />
        {/* Subtle top sky vignette for crisp text contrast */}
        <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-[#030712]/85 via-[#051124]/40 to-transparent pointer-events-none" />
        {/* Subtle bottom tarmac vignette for the horizontal booking console */}
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#02050C]/90 via-[#040A18]/50 to-transparent pointer-events-none" />
      </div>

      {/* FIRST-RIDE 10% OFF WELCOME PROMO BANNER */}
      <FirstRidePromoBanner />

      {/* TOP SKY AREA: Open Headline, Value Proposition & Direct Contact (Above Jet & Suburban) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-1 sm:pt-3">
        {/* Ultra-Transparent Sheer Floating Canopy: 100% unobstructed view of private jet airplane and suburban */}
        <div className="max-w-4xl lg:max-w-5xl rounded-3xl p-2 sm:p-5 space-y-3 sm:space-y-3.5 text-left bg-transparent backdrop-blur-none border-none shadow-none">
          {/* Pill Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#06101E]/95 border border-[#F5A623]/60 text-xs font-bold text-[#F5A623] tracking-widest uppercase shadow-xl shadow-black/80 backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-[#F5A623] animate-pulse" />
            <span className="text-[11px] tracking-[0.2em] text-[#F5A623] font-bold">
              Mississauga • Toronto • GTA • Pearson Airport (YYZ)
            </span>
          </motion.div>

          {/* Grand Headline with Primary SEO Keyword & Brand */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.08] drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]"
          >
            Limo Service Mississauga &amp; Toronto –{" "}
            <span className="gold-gradient-text drop-shadow-[0_2px_24px_rgba(245,166,35,0.6)]">
              Royal Twelve Limo
            </span>
          </motion.h1>

          {/* Dynamic Rotating Service Line */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: "easeOut" }}
            className="flex flex-wrap items-center gap-2.5 text-base sm:text-xl lg:text-2xl font-semibold text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
          >
            <span className="text-[#CBD5E1] font-normal">for</span>
            <span className="inline-flex items-center px-3.5 py-1 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/60 text-[#F5A623] font-extrabold tracking-wide shadow-inner backdrop-blur-md transition-all duration-300">
              {services[currentServiceIndex]}
            </span>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: "easeOut" }}
            className="text-xs sm:text-sm lg:text-base text-[#E2E8F0] max-w-2xl leading-relaxed font-normal drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
          >
            Royal Twelve Limo is Mississauga, Toronto and the GTA&apos;s premier 24/7 black SUV chauffeur service, founded by Syed Kamran Ali. Offering Black SUV and Black chauffeur options, airport transfers, corporate travel, weddings, and private FBO aviation transfers.
          </motion.p>

          {/* Highlighted CA$85 Pearson Airport Flat-Rate Offer Banner */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.27, ease: "easeOut" }}
            className="max-w-2xl rounded-2xl bg-[#06101E]/90 border border-[#F5A623]/65 px-4 py-3 sm:px-5 sm:py-3.5 backdrop-blur-md shadow-xl shadow-black/80 space-y-1"
          >
            <p className="text-xs sm:text-sm font-extrabold text-[#F5A623] leading-snug">
              Mississauga to Pearson Airport (YYZ) from CA$85 + 10% off your first ride — 6 passengers, one flat price.
            </p>
            <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
              Starting fare is for nearby/base-area Mississauga pickups. Final flat rate is confirmed by pickup area before you book; farther areas are charged extra. No surge pricing.
            </p>
          </motion.div>

          {/* Quick Action CTAs - Day & Night High-Contrast Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1.5"
          >
            {/* 1. Book a Ride CTA Button */}
            <a
              href="#booking-bar"
              className="w-full sm:w-auto px-6 py-3 sm:px-7 sm:py-3.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest bg-gradient-to-r from-[#F5A623] via-[#FFB733] to-[#E5982A] text-black inline-flex items-center justify-center gap-2 shadow-xl shadow-[#F5A623]/40 hover:shadow-[#F5A623]/60 hover:brightness-110 active:scale-95 transition-all cursor-pointer ring-2 ring-[#FFD27D]/50 whitespace-nowrap"
            >
              <span className="text-black font-black">Book a Ride</span>
              <ArrowRight className="w-4 h-4 text-black" />
            </a>

            {/* 2. Direct 24/7 Dispatch Phone Call Button */}
            <a
              href="tel:+14372149283"
              className="w-full sm:w-auto px-5 py-3 sm:px-6 sm:py-3.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider bg-black/90 hover:bg-black border-2 border-[#F5A623] text-white hover:text-[#F5A623] inline-flex items-center justify-center gap-2.5 backdrop-blur-md shadow-lg shadow-black/80 hover:shadow-[#F5A623]/30 active:scale-95 transition-all ring-1 ring-white/10 whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-[#F5A623] flex-shrink-0 animate-pulse" />
              <span className="text-white font-bold tracking-wide">
                24/7 Dispatch: <span className="text-[#F5A623] font-black">(437) 214-9283</span>
              </span>
            </a>

            {/* 3. Explore Executive Fleet Badge Button */}
            <Link
              href="/#fleet"
              className="w-full sm:w-auto px-5 py-3 sm:px-6 sm:py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide bg-white/15 hover:bg-white/25 border border-white/35 hover:border-[#F5A623] text-white hover:text-[#F5A623] inline-flex items-center justify-center gap-2 backdrop-blur-md shadow-md active:scale-95 transition-all group ring-1 ring-white/10 whitespace-nowrap"
            >
              <Car className="w-4 h-4 text-[#F5A623] flex-shrink-0" />
              <span className="text-white group-hover:text-[#F5A623] transition-colors font-medium">
                Explore Executive Fleet
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-white/80 group-hover:text-[#F5A623] transition-colors" />
            </Link>
          </motion.div>
        </div>
      </div>

      {/* MOBILE SHOWCASE WINDOW: On mobile devices, show full uncropped panoramic view of Jet + Suburban */}
      <div className="relative z-10 w-full px-4 my-4 block lg:hidden">
        <div className="relative aspect-[2.33/1] w-full rounded-2xl overflow-hidden border border-[#F5A623]/30 shadow-2xl shadow-black/80 ring-1 ring-white/10">
          <Image
            src="/images/royal12/hero-suburban-jet.jpg"
            alt="Pearson airport black SUV and Mississauga airport limo — Toronto limo service"
            fill
            sizes="100vw"
            quality={100}
            unoptimized
            className="object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/70 border border-[#38BDF8]/30 text-[9px] font-bold text-[#38BDF8] uppercase tracking-wider">
            <Sparkles className="w-2.5 h-2.5 text-[#38BDF8]" />
            <span>Private Jet</span>
          </div>
          <div className="absolute bottom-2 right-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/70 border border-[#F5A623]/40 text-[9px] font-bold text-[#F5A623] uppercase tracking-wider">
            <Car className="w-2.5 h-2.5 text-[#F5A623]" />
            <span>Black SUV • Black</span>
          </div>
        </div>
      </div>

      {/* DESKTOP CENTER STAGE: Visual Labels for Airplane (Left) & Owned Executive SUV (Right) */}
      <div className="relative z-10 w-full min-h-[60px] lg:min-h-[100px] pointer-events-none hidden lg:flex items-center justify-between px-8 lg:px-14">
        {/* Subtle Airplane Showcase Pill (Left) */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#030712]/60 border border-[#38BDF8]/20 backdrop-blur-md text-[11px] font-semibold text-[#38BDF8] tracking-wider uppercase shadow-lg opacity-85 hover:opacity-100 transition-opacity">
          <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>FBO Private Aviation Transfers</span>
        </div>

        {/* Owned Flagship SUV Pill (Right) */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#030712]/70 border border-[#F5A623]/35 backdrop-blur-md text-[11px] font-semibold text-[#F5A623] tracking-wider uppercase shadow-lg opacity-90 hover:opacity-100 transition-opacity">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Car className="w-3.5 h-3.5 text-[#F5A623]" />
          <span>{heroFleetLabel}</span>
        </div>
      </div>

      {/* BOTTOM TARMAC: Sleek Horizontal Crystal Glass Quick-Booking Bar & Trust Strip */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full" id="booking-bar">
        {/* Horizontal Crystal Booking Console */}
        <motion.div
          id="hero-booking-console"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="booking-console-container rounded-2xl sm:rounded-3xl bg-[#06101E]/95 border border-[#F5A623]/30 backdrop-blur-xl p-3.5 sm:p-4 lg:p-5 shadow-2xl shadow-black/95 ring-1 ring-white/10 transition-all duration-300"
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
              {/* 1. Pickup Location (lg:col-span-4) */}
              <div className="relative lg:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#F5A623] mb-1">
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
                  placeholder="Airport, Hotel, or Address"
                  required
                  iconColorClassName="text-[#F5A623]"
                  showGpsButton
                  isLocating={isLocating}
                  onRequestGps={() => handleGetLocation("pickup")}
                  inputClassName="booking-input w-full bg-[#0A1628] border border-[#F5A623]/25 focus:border-[#F5A623] rounded-xl pl-9 pr-14 py-2 text-xs sm:text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#F5A623] transition-all"
                  ariaLabel="Pickup Location"
                />
              </div>

              {/* Swap Button (between pickup and dropoff on desktop) */}
              <div className="hidden lg:flex items-center justify-center lg:col-span-1 pb-1">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="booking-swap-btn w-7 h-7 rounded-full bg-[#0A1628] border border-[#F5A623]/30 text-[#F5A623] hover:bg-[#F5A623] hover:text-black flex items-center justify-center transition-all cursor-pointer shadow-md"
                  title="Swap Pickup & Dropoff"
                >
                  <ArrowDownUp className="w-3 h-3" />
                </button>
              </div>

              {/* 2. Drop Location (lg:col-span-4) */}
              <div className="relative lg:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#F5A623] mb-1">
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
                  placeholder="Airport, Hotel, or Destination"
                  required
                  iconColorClassName="text-[#F5A623]"
                  showGpsButton
                  isLocating={isLocating}
                  onRequestGps={() => handleGetLocation("dropoff")}
                  inputClassName="booking-input w-full bg-[#0A1628] border border-[#F5A623]/25 focus:border-[#F5A623] rounded-xl pl-9 pr-14 py-2 text-xs sm:text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#F5A623] transition-all"
                  ariaLabel="Drop Location"
                />
              </div>

              {/* 3. Action Submit Button (lg:col-span-3) */}
              <div className="lg:col-span-3">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-widest gold-button inline-flex items-center justify-center gap-2 shadow-xl shadow-[#F5A623]/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Calculate Fare & Reserve</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick date, time & fleet sub-strip (mobile full-width unclipped date/time) */}
            <div className="booking-sub-strip flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 pt-2.5 border-t border-[#F5A623]/15 text-xs text-[#94A3B8]">
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Calendar className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    aria-label="Pickup Date"
                    className="booking-date-input rounded-lg px-2.5 py-1.5 sm:py-1 text-xs focus:outline-none cursor-pointer transition-colors w-full sm:w-auto min-w-0"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Clock className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    aria-label="Pickup Time"
                    className="booking-time-input rounded-lg px-2.5 py-1.5 sm:py-1 text-xs focus:outline-none cursor-pointer transition-colors w-full sm:w-auto min-w-0"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Car className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                  <select
                    value={vehicle}
                    onChange={(e) => setVehicle(e.target.value)}
                    aria-label="Vehicle Option"
                    className="booking-vehicle-select rounded-lg px-2.5 py-1.5 sm:py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#F5A623] cursor-pointer transition-colors shadow-sm w-full sm:w-auto max-w-full"
                  >
                    <option value="Black SUV">Black SUV</option>
                    <option value="Black">Black</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#F5A623]">
                <Shield className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Verified Account Gate • Free 24hr Cancellation (30% within 24h)</span>
              </div>
            </div>
          </form>
        </motion.div>

        {/* Trust Strip */}
        <div className="booking-trust-strip grid grid-cols-2 md:grid-cols-4 gap-2 pt-3 max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
            <Shield className="w-3 h-3 text-[#F5A623]" />
            <span>100% Commercial Policy</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
            <Clock className="w-3 h-3 text-[#F5A623]" />
            <span>24/7 Round-the-Clock Dispatch</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
            <MapPin className="w-3 h-3 text-[#F5A623]" />
            <span>Pearson Airport (YYZ) & GTA Hub</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
            <Phone className="w-3 h-3 text-[#F5A623]" />
            <span>Direct Chauffeur: (437) 214-9283</span>
          </div>
        </div>
      </div>
    </section>
  );
}
