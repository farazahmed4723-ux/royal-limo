"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Users, Briefcase, Shield, Sparkles, Check, Car } from "lucide-react";
import ScrollReveal, { StaggerContainer, PopItem, FloatingPopBadge } from "./ScrollReveal";
import CustomVehicleRequestBanner from "./CustomVehicleRequestBanner";

const VEHICLE_OPTIONS = [
  {
    id: "black-suv",
    name: "Black SUV",
    desc: "Engineered for executive privacy and effortless highway cruising across Toronto, Pearson Airport (YYZ), and the wider Golden Horseshoe. Unmatched rear passenger legroom and luggage volume.",
    image: "/images/royal12/fleet-suburban-black.jpg",
    specs: [
      { label: "Max Passengers", value: "Up to 6 Passengers", icon: Users },
      { label: "Luggage Capacity", value: "Up to 6 Suitcases", icon: Briefcase },
      { label: "Option", value: "Black SUV", icon: Shield },
      { label: "Exterior Color", value: "Jet Obsidian Black", icon: Sparkles },
    ],
  },
  {
    id: "black",
    name: "Black",
    desc: "Refined all-black chauffeured transportation across Toronto, Pearson Airport (YYZ), and the Greater Toronto Area with private, quiet comfort for business and airport travel.",
    image: "/images/royal12/fleet-suburban-black.jpg",
    specs: [
      { label: "Max Passengers", value: "Up to 4 Passengers", icon: Users },
      { label: "Luggage Space", value: "Generous Cargo", icon: Briefcase },
      { label: "Option", value: "Black", icon: Shield },
      { label: "Exterior Color", value: "Jet Obsidian Black", icon: Sparkles },
    ],
  },
];

export default function FleetSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const activeVehicle = VEHICLE_OPTIONS[selectedIdx];

  const features = [
    "Acoustic privacy glass & tinted passenger windows",
    "Executive heated and ventilated handcrafted leather seating",
    "Tri-zone independent rear climate controls",
    "High-speed device charging ports (USB-C & 110V outlets)",
    "Bose Centerpoint surround sound acoustics",
    "Complimentary chilled bottled spring water & mints",
    "Commercial livery permits and $5M passenger liability insurance",
    "Ample rear cargo room designed for airport luggage & golf bags",
  ];

  return (
    <section id="fleet" className="py-24 bg-[var(--bg-primary)] relative scroll-mt-20 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Spring Pop */}
        <ScrollReveal direction="up" distance={35} className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)] px-3.5 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] inline-flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5" />
            <span>Fleet Selection</span>
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] mt-3">
            Select Your Vehicle Option
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">
            Choose between <strong>Black SUV</strong> and <strong>Black</strong> for your chauffeured travel across Toronto, Mississauga, and Pearson Airport (YYZ).
          </p>

          {/* Two Vehicle Option Tabs: Black SUV & Black */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
            {VEHICLE_OPTIONS.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold tracking-wide transition-all cursor-pointer flex items-center gap-2 ${
                  i === selectedIdx
                    ? "bg-[var(--accent-gold)] text-black shadow-lg shadow-[var(--accent-gold)]/25 ring-2 ring-[var(--accent-gold)]/60"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent-gold)]/50"
                }`}
              >
                <Car className="w-4 h-4" />
                <span>{v.name}</span>
              </button>
            ))}
          </div>
        </ScrollReveal>

        {/* Vehicle Showcase Container (Existing Images & Layout Preserved) */}
        <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-10 shadow-[var(--shadow-luxury)] transition-colors duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Gallery Left with Spring Reveal */}
            <ScrollReveal direction="left" distance={45} className="lg:col-span-7 space-y-4">
              {/* Primary Exterior Shot */}
              <div className="relative h-72 sm:h-96 w-full rounded-2xl overflow-hidden border border-[#F5A623]/25 bg-[#050507] shadow-2xl">
                <Image
                  src={activeVehicle.image}
                  alt={`Royal Twelve Limo ${activeVehicle.name} chauffeur service in Mississauga and Toronto`}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 700px"
                  className="object-cover object-center filter brightness-[1.05] contrast-[1.06]"
                />
                <FloatingPopBadge duration={3.6} className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-full bg-[var(--bg-card)]/90 border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-gold)] backdrop-blur-md shadow-md flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{activeVehicle.name}</span>
                </FloatingPopBadge>

                {/* Bottom pill */}
                <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-black/80 backdrop-blur-md text-xs text-white border border-white/10">
                  <span className="font-bold text-[var(--accent-gold)]">
                    {activeVehicle.name}
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                    24/7 Dispatch
                  </span>
                </div>
              </div>

              {/* Secondary Views (Interior & Rear) */}
              <div className="grid grid-cols-2 gap-4">
                <div className="relative h-44 rounded-xl overflow-hidden border border-[var(--border-subtle)] group">
                  <Image
                    src="/images/royal12/suburban-interior.jpg"
                    alt="Executive Leather Interior"
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded bg-black/80 text-[10px] text-white">
                    Executive Cabin
                  </div>
                </div>

                <div className="relative h-44 rounded-xl overflow-hidden border border-[var(--border-subtle)] group">
                  <Image
                    src="/images/royal12/suburban-black-2.jpg"
                    alt="Jet Black Rear Profile"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded bg-black/80 text-[10px] text-white">
                    Rear Jet Black Profile
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Vehicle Details Right */}
            <ScrollReveal direction="right" distance={45} className="lg:col-span-5 space-y-6 text-left">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
                  {activeVehicle.name}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2">
                  {activeVehicle.desc}
                </p>
              </div>

              {/* 4 Quick Spec Badges with Staggered Pop */}
              <StaggerContainer staggerDelay={0.08} className="grid grid-cols-2 gap-3">
                {activeVehicle.specs.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <PopItem
                      key={i}
                      yDistance={30}
                      hoverElevation={-6}
                      className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center gap-3 cursor-default transition-colors duration-300"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-gold)] flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                          {item.label}
                        </div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          {item.value}
                        </div>
                      </div>
                    </PopItem>
                  );
                })}
              </StaggerContainer>

              {/* Feature Checklist */}
              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                  Cabin Amenities &amp; Standards
                </div>
                <div className="space-y-2">
                  {features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                      <div className="w-4 h-4 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-gold)] flex-shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA */}
              <div className="pt-2">
                <Link
                  href={`/?vehicle=${encodeURIComponent(activeVehicle.name)}#booking-quote-engine`}
                  onClick={(e) => {
                    const bookingEl = document.getElementById("booking-quote-engine");
                    if (bookingEl) {
                      e.preventDefault();
                      window.dispatchEvent(
                        new CustomEvent("royal12_select_vehicle", {
                          detail: { vehicle: activeVehicle.name },
                        })
                      );
                      bookingEl.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className="w-full sm:w-auto px-7 py-3 rounded-full text-xs font-bold uppercase tracking-widest gold-button inline-flex items-center justify-center gap-2 shadow-lg shadow-[#D4AF63]/25 cursor-pointer"
                >
                  <span>Book {activeVehicle.name}</span>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Additional Vehicle Request */}
        <CustomVehicleRequestBanner />
      </div>
    </section>
  );
}
