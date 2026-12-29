"use client";

import Image from "next/image";
import { Phone, Mail, MapPin, Clock, ShieldCheck } from "lucide-react";
import ScrollReveal, { PopCard } from "./ScrollReveal";
import QuoteForm from "./QuoteForm";

export default function ContactSection() {
  return (
    <section id="contact" className="py-24 bg-[var(--bg-primary)] relative border-t border-[var(--border-subtle)] scroll-mt-20 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" distance={35} className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)]">
            24/7 Direct Livery Concierge
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] mt-2">
            Contact Royal 12 Limo
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-3 leading-relaxed">
            Speak directly with executive dispatch or founder Syed Kamran Ali for tailored corporate itineraries, Pearson airport meet-and-greets, and bespoke chauffeur bookings.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Direct Info & Founder Card */}
          <div className="lg:col-span-5 space-y-6 text-left">
            <PopCard delay={0.1} yDistance={30} hoverY={-4} className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-luxury)] transition-colors duration-300">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#F3E5AB] via-[var(--accent-gold)] to-[#8C6B28] p-[2px] flex-shrink-0 shadow-md">
                  <div className="relative w-full h-full rounded-full overflow-hidden">
                    <Image
                      src="/images/royal12/syed-kamran-ali.jpg"
                      alt="Syed Kamran Ali, founder of Royal Twelve Limo"
                      fill
                      className="object-cover object-top"
                    />
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
                    SYED KAMRAN ALI
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-gold)] px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)]">
                      Owner &amp; Founder
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">2+ Yrs Exp</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
                Personally reviewing every booking and ensuring each Black SUV and Black vehicle arrives immaculately prepared with white-glove executive hospitality.
              </p>

              <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                <a
                  href="tel:+14372149283"
                  className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-gold)] flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Direct Chauffeur &amp; Dispatch</div>
                    <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                      +1 (437) 214-9283
                    </div>
                  </div>
                </a>

                <a
                  href="mailto:royaltwelve.ca@gmail.com"
                  className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-gold)] flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Business &amp; Billing Email</div>
                    <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                      royaltwelve.ca@gmail.com
                    </div>
                  </div>
                </a>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-gold)] flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Service Area</div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      Mississauga, Toronto &amp; Greater Toronto Area (GTA)
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span>24/7 Round-the-Clock Dispatch</span>
                </span>
                <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>$5M Commercial Insurance</span>
                </span>
              </div>
            </PopCard>
          </div>

          {/* Right Column: Standard Simple 10-Field Quote Form */}
          <div className="lg:col-span-7">
            <QuoteForm
              isAirport
              defaultService="Chauffeur Quote & Inquiry"
              title="Get My Flat Rate"
              subtitle="No holiday surge. Flat rate locked in before your trip."
            />
          </div>
        </div>
      </div>
    </section>
  );
}
