import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Users, Briefcase, Sparkles, ChevronRight, Phone, CheckCircle2 } from "lucide-react";
import QuoteForm from "@/components/QuoteForm";
import FaqAccordion, { FaqItem } from "@/components/FaqAccordion";
import CustomVehicleRequestBanner from "@/components/CustomVehicleRequestBanner";

export const metadata: Metadata = {
  title: "Fleet Selection | Black SUV & Black – Royal Twelve Limo",
  description:
    "Choose Black SUV or Black chauffeured transportation across Mississauga, Toronto, and Pearson Airport (YYZ). Looking for a different vehicle? Contact us with your requirements.",
  alternates: {
    canonical: "https://royaltwelvelimo.com/fleet/",
  },
  openGraph: {
    title: "Fleet Selection | Black SUV & Black – Royal Twelve Limo",
    description:
      "Choose Black SUV or Black chauffeured transportation across Mississauga, Toronto, and Pearson Airport (YYZ).",
    url: "https://royaltwelvelimo.com/fleet/",
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
  },
};

const FLEET_OPTIONS = [
  {
    name: "Black SUV",
    passengers: "Up to 6 passengers",
    luggage: "Up to 6 Full-Size Luggage Bags",
    image: "/images/royal12/fleet-suburban-black.jpg",
    alt: "Black SUV chauffeur service in Mississauga and Toronto",
    features: [
      "All-Black Jet Metallic Exterior",
      "Perforated Jet Black Leather Seating",
      "Tri-Zone Automatic Climate Control",
      "Acoustic Laminated Privacy Glass",
      "High-Speed Mobile Device USB Ports",
      "Smooth Executive Suspension",
    ],
  },
  {
    name: "Black",
    passengers: "Up to 4 passengers",
    luggage: "Generous Luggage Capacity",
    image: "/images/royal12/suburban-black-2.jpg",
    alt: "Black chauffeur service in Mississauga and Toronto",
    features: [
      "All-Black Exterior Finish",
      "Quiet Privacy Cabin",
      "Climate-Controlled Interior",
      "Onboard Charging Ports",
      "Complimentary Bottled Water",
      "24/7 Chauffeur Dispatch",
    ],
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Which vehicle options can I book online?",
    answer:
      "You can select between Black SUV and Black directly in our online booking and quote forms.",
  },
  {
    question: "Looking for a different vehicle?",
    answer:
      "Contact us with your requirements, and we'll do our best to arrange your preferred vehicle, subject to availability.",
  },
  {
    question: "How are the vehicles cleaned and inspected?",
    answer:
      "Every vehicle undergoes rigorous mechanical safety inspections and is fully hand-detailed, sanitized, and restocked with complimentary bottled water and phone chargers before every dispatch assignment.",
  },
  {
    question: "Can I request child safety seats?",
    answer:
      "Yes. Forward-facing, rear-facing, and booster child safety seats are available upon advance request when booking your reservation.",
  },
];

export default function FleetPage() {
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
        name: "Fleet",
        item: "https://royaltwelvelimo.com/fleet/",
      },
    ],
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Hero Header */}
      <section className="relative pt-32 pb-20 overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-[var(--accent-gold)] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[var(--accent-gold)] font-medium">Fleet</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Black SUV &amp; Black</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] tracking-tight max-w-4xl leading-[1.1]">
            Fleet Selection – Royal Twelve Limo
          </h1>

          <p className="text-sm sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Choose between Black SUV and Black for your airport, corporate, or private chauffeur travel across Mississauga, Toronto, and the GTA.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/#booking-quote-engine"
              className="px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-lg"
            >
              Book Online Now
            </Link>
            <a
              href="tel:+14372149283"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
            >
              <Phone className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>Call 24/7: +1 (437) 214-9283</span>
            </a>
          </div>
        </div>
      </section>

      {/* Two Fleet Options: Black SUV & Black + Additional Vehicle Request */}
      <section className="py-20 bg-[var(--bg-card)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {FLEET_OPTIONS.map((option) => (
            <div
              key={option.name}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] shadow-xl"
            >
              {/* Vehicle Image (Existing Image Preserved) */}
              <div className="lg:col-span-6 relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
                <Image
                  src={option.image}
                  alt={option.alt}
                  fill
                  quality={90}
                  className="object-cover"
                />
              </div>

              {/* Vehicle Specs */}
              <div className="lg:col-span-6 text-left space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                    {option.name}
                  </h2>
                </div>

                {/* Capacity Badges */}
                <div className="flex flex-wrap gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                    <Users className="w-4 h-4 text-[var(--accent-gold)]" />
                    <span>{option.passengers}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                    <Briefcase className="w-4 h-4 text-[var(--accent-gold)]" />
                    <span>{option.luggage}</span>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Key Amenities &amp; Standards:
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                    {option.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 flex flex-wrap gap-4">
                  <Link
                    href={`/?vehicle=${encodeURIComponent(option.name)}#booking-quote-engine`}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] hover:underline"
                  >
                    <span>Book {option.name} Online</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {/* Additional Vehicle Request */}
          <CustomVehicleRequestBanner />
        </div>
      </section>

      {/* Quote Form Section */}
      <section id="quote-form" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <QuoteForm
          isAirport={false}
          defaultService="Fleet Booking"
          title="Request a Flat-Rate Quote"
          subtitle="Select Black SUV or Black, enter your route details, and receive a confirmed flat-rate quote."
        />
      </section>

      {/* FAQ Section */}
      <section className="py-20 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FaqAccordion
            items={FAQ_ITEMS}
            title="Fleet FAQ"
            subtitle="Frequently asked questions regarding our vehicle options and service standards."
          />
        </div>
      </section>
    </div>
  );
}
