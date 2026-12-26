import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plane, ShieldCheck, Clock, Luggage, MapPin, Phone, CheckCircle2, ChevronRight, Star, MessageCircle } from "lucide-react";
import QuoteForm from "@/components/QuoteForm";
import FaqAccordion, { FaqItem } from "@/components/FaqAccordion";

export const metadata: Metadata = {
  title: "Mississauga Airport Limo | Pearson YYZ Chauffeur – Royal Twelve Limo",
  description:
    "Reliable Mississauga airport limo to Pearson YYZ & Billy Bishop YTZ. Flight tracking, 24/7 dispatch & flat rates in luxury SUVs. Get your free quote now.",
  alternates: {
    canonical: "https://royaltwelvelimo.com/mississauga-airport-limo/",
  },
  openGraph: {
    title: "Mississauga Airport Limo | Pearson YYZ Chauffeur – Royal Twelve Limo",
    description:
      "Reliable Mississauga airport limo to Pearson YYZ & Billy Bishop YTZ. Flight tracking, 24/7 dispatch & flat rates in luxury SUVs. Get your free quote now.",
    url: "https://royaltwelvelimo.com/mississauga-airport-limo/",
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
  },
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What happens if my arrival flight at Toronto Pearson (YYZ) is delayed?",
    answer:
      "All airport transfers with Royal Twelve Limo include real-time flight tracking. Your chauffeur monitors your flight status from takeoff to touchdown. Whether your flight lands early or gets delayed by hours, your pickup schedule automatically adjusts with complimentary wait time on all arrivals.",
  },
  {
    question: "How many passengers and pieces of luggage can your airport SUVs accommodate?",
    answer:
      "Our Black SUV accommodates up to 6 passengers and up to 6 suitcases (and our Black option seats up to 4 passengers) for airport transfers. Looking for a different vehicle? Contact us with your requirements, subject to availability.",
  },
  {
    question: "Where do I meet my chauffeur at Pearson Airport Terminal 1 and Terminal 3?",
    answer:
      "Upon landing and collecting your luggage, you will receive an SMS and call from your personal chauffeur. For standard curbside pickup, follow airport signs to prearranged limousine posts (Door A at Terminal 1, Door D at Terminal 3). Inside meet-and-greet service with a personalized name sign is also available upon request.",
  },
  {
    question: "Is the price confirmed before I book my Mississauga airport limo?",
    answer:
      "Yes. In accordance with Royal Twelve Limo's strict pricing transparency policy, your flat-rate quote is fully confirmed before you book. We never charge surge pricing or surprise fees for traffic delays.",
  },
  {
    question: "What is the cancellation policy for airport transfers?",
    answer:
      "Cancellations made 24 hours or more in advance are 100% fully refundable. For cancellations made under 24 hours prior to scheduled pickup, 30% is non-refundable to cover chauffeur dispatch allocation, and 70% is promptly refunded.",
  },
];

export default function MississaugaAirportLimoPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://royaltwelvelimo.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Mississauga Airport Limo",
        item: "https://royaltwelvelimo.com/mississauga-airport-limo/",
      },
    ],
  };

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Airport Limousine Service",
    provider: {
      "@type": "LocalBusiness",
      name: "Royal Twelve Limo",
      telephone: "+14372149283",
      email: "royaltwelve.ca@gmail.com",
      url: "https://royaltwelvelimo.com",
    },
    areaServed: [
      { "@type": "City", name: "Mississauga" },
      { "@type": "Airport", name: "Toronto Pearson International Airport (YYZ)" },
      { "@type": "Airport", name: "Billy Bishop Toronto City Airport (YTZ)" },
    ],
    description:
      "Premier Mississauga airport limousine and executive black SUV transfer service to Toronto Pearson Airport (YYZ) and Billy Bishop (YTZ) with flight tracking.",
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Hero Header */}
      <section className="relative pt-24 sm:pt-32 pb-12 sm:pb-20 overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="absolute inset-0 z-0 opacity-20">
          <Image
            src="/images/royal12/hero-suburban-jet.jpg"
            alt="Black executive SUV for Pearson airport transfers in Mississauga"
            fill
            priority
            quality={82}
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/80 via-[var(--bg-primary)]/95 to-[var(--bg-primary)]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-3 sm:space-y-6">
          {/* Breadcrumb Nav */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-[var(--accent-gold)] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[var(--accent-gold)] font-medium">Mississauga Airport Limo</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <Plane className="w-3.5 h-3.5" />
            <span>Serving Mississauga &amp; Pearson (YYZ) / YTZ</span>
          </div>

          <h1 className="font-display text-[24px] sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] tracking-tight max-w-4xl leading-[1.1]">
            Mississauga Airport Limo Service to Pearson YYZ &amp; YTZ
          </h1>

          <p className="text-[13px] sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-snug sm:leading-relaxed">
            Experience punctual, executive airport transportation from your Mississauga home, office, or hotel. Real-time flight tracking, professional chauffeurs, and spacious black SUVs for up to 6&nbsp;passengers.
          </p>

          {/* Highlighted Pearson Airport Flat-Rate Offer (All 6 Peak Travel Conversion Lines) */}
          <div className="max-w-2xl rounded-2xl bg-[var(--accent-gold)]/10 border border-[var(--accent-gold)]/55 p-3.5 sm:p-5 shadow-lg space-y-1.5 sm:space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[var(--accent-gold)] text-black text-[11px] font-black uppercase tracking-wider">
                10% off first ride with code ROYAL10
              </span>
              <span className="text-xs font-bold text-emerald-500">
                No holiday surge. Flat rate locked in before your trip.
              </span>
            </div>

            <p className="text-sm sm:text-base font-bold text-[var(--accent-gold)] leading-snug">
              Nearby Mississauga pickup within 18&nbsp;km: <span className="whitespace-nowrap">$85</span> flat. With <span className="whitespace-nowrap">ROYAL10</span> you pay <span className="whitespace-nowrap">$86.45</span> including HST. Farther areas extra — final flat rate confirmed before booking.
            </p>

            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              <strong>Pearson pickup: Terminal 1 and Terminal 3.</strong> We track your flight and meet you at arrivals. <strong className="text-emerald-500">45 minutes free wait.</strong>
            </p>

            <p className="text-xs sm:text-sm font-semibold text-[var(--accent-gold)] leading-snug">
              Free child seat on request — mention it when booking.
            </p>

            <div className="pt-2 border-t border-[var(--accent-gold)]/25 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[var(--text-primary)]">
              <a
                href="https://g.page/r/CQYyYgEgZId3EBM/review"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[var(--accent-gold)] transition-colors"
              >
                <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623]" />
                <span>5.0 rating on Google</span>
              </a>
              <span className="text-[var(--accent-gold)]">•</span>
              <span className="whitespace-nowrap">6&nbsp;passengers, 6&nbsp;bags, one price</span>
              <span className="text-[var(--accent-gold)]">•</span>
              <span>Black SUV</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
            <a
              href="tel:+14372149283"
              className="min-h-[46px] px-4 sm:px-6 py-3 rounded-xl sm:rounded-full text-xs font-black uppercase tracking-wider gold-button shadow-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Phone className="w-4 h-4 flex-shrink-0" />
              <span>Call (437) 214-9283</span>
            </a>
            <a
              href="https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20need%20a%20Mississauga%20Pearson%20Airport%20flat%20rate%20(ROYAL10)."
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-4 sm:px-6 py-3 rounded-xl sm:rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              <span>WhatsApp 24/7</span>
            </a>
            <a
              href="#quote-form"
              className="col-span-2 sm:col-span-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl sm:rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors whitespace-nowrap"
            >
              <span>Get My Flat Rate</span>
            </a>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="py-16 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold mb-10 text-left">
            Why Choose Our Mississauga Airport Chauffeur Service
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center">
                <Plane className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Automated Flight Tracking
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                We track every commercial and private flight into Toronto Pearson and Billy Bishop, including 45 minutes free wait time for airport arrivals so your pickup adjusts automatically with zero stress.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center">
                <Luggage className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Massive Luggage Capacity
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Traveling with family or oversized bags? Our Black SUV and Black options accommodate your luggage with ease.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                24/7 Guaranteed Flat Rate
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Price confirmed by quote before you book. No meter anxiety, no surge multiples, and direct chauffeur dispatch round the clock.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quote Form Section */}
      <section id="quote-form" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <QuoteForm
          isAirport={true}
          defaultService="Mississauga Airport Limo"
          title="Get a Mississauga Airport Limo Quote"
          subtitle="Enter your pickup location in Mississauga, travel dates, and flight number for a confirmed flat-rate estimate."
        />
      </section>

      {/* FAQ Section */}
      <section className="py-20 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FaqAccordion
            items={FAQ_ITEMS}
            title="Mississauga Airport Limo FAQ"
            subtitle="Clear, verified answers regarding Pearson YYZ pickups, wait times, and fleet specifications."
          />
        </div>
      </section>
    </div>
  );
}
