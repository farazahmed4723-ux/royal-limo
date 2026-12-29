"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Shield,
  Clock,
  ArrowRight,
  Car,
  Phone,
  Sparkles,
  MessageCircle,
  Star,
  Luggage,
} from "lucide-react";
import { BookingData } from "./BookingWidget";
import FirstRidePromoBanner from "./FirstRidePromoBanner";
import QuoteForm from "./QuoteForm";

interface HeroSectionProps {
  onFindRide?: (data: BookingData) => void;
}

export default function HeroSection({ onFindRide: _onFindRide }: HeroSectionProps) {
  void _onFindRide;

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

  const heroFleetLabel = "Black SUV • Black";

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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* LEFT COLUMN: Headline, Dec 27 Offer Box, Call & WhatsApp CTAs — All Above Fold on 390px Mobile */}
          <div className="lg:col-span-6 space-y-2.5 sm:space-y-3.5 text-left lg:pt-2">
            {/* Compact Location Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#06101E]/95 border border-[#F5A623]/60 text-[10px] sm:text-[11px] font-bold text-[#F5A623] tracking-wider uppercase shadow-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623] animate-pulse flex-shrink-0" />
              <span>Mississauga • Toronto • GTA • Pearson (YYZ)</span>
            </div>

            {/* Grand Headline (H1) */}
            <h1 className="font-display text-[24px] sm:text-4xl lg:text-5xl xl:text-[50px] font-black tracking-tight text-white leading-[1.08] drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
              Limo Service Mississauga &amp; Toronto –{" "}
              <span className="gold-gradient-text drop-shadow-[0_2px_24px_rgba(245,166,35,0.6)]">
                Royal Twelve Limo
              </span>
            </h1>

            {/* Highlighted $85 + ROYAL10 + Holiday Flat-Rate Offer Box */}
            <div className="rounded-2xl bg-[#06101E]/94 border border-[#F5A623]/75 px-3.5 py-3 sm:px-5 sm:py-4 backdrop-blur-md shadow-xl shadow-black/80 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F5A623] text-black text-[10px] sm:text-[11px] font-black uppercase tracking-wider">
                  10% off first ride with code ROYAL10
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-emerald-400">
                  No holiday surge. Flat rate locked in before your trip.
                </span>
              </div>

              <p className="text-[12.5px] sm:text-sm font-extrabold text-[#F5A623] leading-snug">
                Nearby Mississauga pickup within 18&nbsp;km: <span className="whitespace-nowrap">$85</span> flat. With <span className="whitespace-nowrap">ROYAL10</span> you pay <span className="whitespace-nowrap">$86.45</span> including HST. Farther areas extra — final flat rate confirmed before booking.
              </p>

              <p className="text-[11px] sm:text-xs text-[#E2E8F0] leading-snug">
                <strong className="text-white">Pearson pickup: Terminal 1 and Terminal 3.</strong> We track your flight and meet you at arrivals. <strong className="text-emerald-400">45 minutes free wait.</strong>
              </p>

              <p className="text-[11px] sm:text-xs font-semibold text-[#FDE68A] leading-snug">
                Free child seat on request — mention it when booking.
              </p>

              <div className="pt-1.5 border-t border-[#F5A623]/25 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] sm:text-xs font-bold text-white">
                <a
                  href="https://g.page/r/CQYyYgEgZId3EBM/review"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-white hover:text-[#F5A623] transition-colors"
                >
                  <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623] flex-shrink-0" />
                  <span>5.0 rating on Google</span>
                </a>
                <span className="text-[#F5A623]">•</span>
                <span className="whitespace-nowrap">6&nbsp;passengers, 6&nbsp;bags, one price</span>
                <span className="text-[#F5A623]">•</span>
                <span>Black SUV</span>
              </div>
            </div>

            {/* Above-the-fold Call & WhatsApp CTAs */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 pt-0.5">
              <a
                href="tel:+14372149283"
                className="min-h-[46px] px-3 sm:px-5 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-[#F5A623] via-[#FFB733] to-[#E5982A] text-black inline-flex items-center justify-center gap-1.5 sm:gap-2 shadow-xl shadow-[#F5A623]/35 hover:brightness-110 active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Phone className="w-4 h-4 text-black flex-shrink-0" />
                <span>Call (437) 214-9283</span>
              </a>

              <a
                href="https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20would%20like%20a%20flat-rate%20airport%20quote%20(ROYAL10)."
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] px-3 sm:px-5 py-2.5 rounded-xl sm:rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-emerald-900/40 active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <MessageCircle className="w-4 h-4 flex-shrink-0" />
                <span>WhatsApp 24/7</span>
              </a>

              <a
                href="#booking-quote-engine"
                className="hidden sm:inline-flex min-h-[46px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider bg-black/80 hover:bg-black border border-[#F5A623]/80 text-white hover:text-[#F5A623] items-center justify-center gap-2 backdrop-blur-md shadow-md active:scale-95 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
              >
                <span>Live Fare Calculator</span>
                <ArrowRight className="w-4 h-4 text-[#F5A623]" />
              </a>
            </div>

            {/* Compact Trust Strip */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-semibold text-[#E2E8F0]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>24/7 Dispatch: {services[currentServiceIndex]}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Luggage className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>Up to 6&nbsp;passengers / 6&nbsp;suitcases</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#F5A623] flex-shrink-0" />
                <span>Founded by Syed Kamran Ali</span>
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: Simple 10-Field Flat-Rate Quote Form */}
          <div className="lg:col-span-6" id="booking-bar">
            <div id="hero-booking-console">
              <QuoteForm
                variant="hero"
                isAirport
                defaultService="Airport & Executive Limo"
                title="Get My Flat Rate"
              />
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
