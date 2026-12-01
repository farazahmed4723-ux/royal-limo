import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Users, Briefcase, Sparkles, ChevronRight, Phone, CheckCircle2 } from "lucide-react";
import QuoteForm from "@/components/QuoteForm";
import FaqAccordion, { FaqItem } from "@/components/FaqAccordion";
import CustomVehicleRequestBanner from "@/components/CustomVehicleRequestBanner";

export const metadata: Metadata = {
  title: "Our Executive Fleet | Chevrolet Suburban Black SUV – Royal Twelve Limo",
  description:
    "Book Royal Twelve Limo's owned Executive Black Chevrolet Suburban SUV (max 6 passengers) or submit a custom luxury vehicle request subject to availability.",
  alternates: {
    canonical: "https://royaltwelve.ca/fleet/",
  },
  openGraph: {
    title: "Our Executive Fleet | Chevrolet Suburban Black SUV – Royal Twelve Limo",
    description:
      "Book Royal Twelve Limo's owned Executive Black Chevrolet Suburban SUV (max 6 passengers) or submit a custom luxury vehicle request subject to availability.",
    url: "https://royaltwelve.ca/fleet/",
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
  },
};

const OWNED_FLEET_VEHICLE = {
  name: "Chevrolet Suburban",
  category: "Owned & Directly Bookable • Executive Black SUV",
  passengers: "Maximum capacity: 6 passengers",
  luggage: "Up to 6 Full-Size Luggage Bags",
  image: "/images/royal12/fleet-suburban-black.jpg",
  alt: "All-Black Chevrolet Suburban Executive Black SUV limousine in Mississauga and Toronto",
  features: [
    "All-Black Jet Metallic Exterior",
    "Perforated Jet Black Leather Seating",
    "Tri-Zone Automatic Climate Control",
    "Acoustic Laminated Privacy Glass",
    "High-Speed Mobile Device USB Ports",
    "Magnetic Ride Control Suspension",
  ],
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Which vehicle do you directly own and operate?",
    answer:
      "Royal Twelve Limo owns and directly dispatches our flagship all-black Chevrolet Suburban (Executive Black SUV, maximum capacity 6 passengers). It is automatically selected for standard bookings.",
  },
  {
    question: "Can I request a Cadillac Escalade, GMC Yukon, or another luxury vehicle?",
    answer:
      "Yes. While those vehicles are not company-owned inventory, you can submit a Custom Vehicle Request through our website. Our team will check availability and provide a personalized quotation before anything is confirmed.",
  },
  {
    question: "How much luggage can fit in the Chevrolet Suburban?",
    answer:
      "Our full-size Executive Black Chevrolet Suburban provides dedicated cargo space for up to 6 full-sized checked suitcases plus carry-on bags without compromising passenger legroom.",
  },
  {
    question: "How is the vehicle cleaned and inspected?",
    answer:
      "Our vehicle undergoes rigorous mechanical safety inspections and is fully hand-detailed, sanitized, and restocked with complimentary bottled water and phone chargers before every dispatch assignment.",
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
        item: "https://royaltwelve.ca/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Fleet",
        item: "https://royaltwelve.ca/fleet/",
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
            <span className="text-[var(--accent-gold)] font-medium">Executive Fleet</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Owned &amp; Directly Bookable Flagship SUV</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] tracking-tight max-w-4xl leading-[1.1]">
            Executive Black Chevrolet Suburban – Royal Twelve Limo
          </h1>

          <p className="text-sm sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Our directly bookable flagship vehicle is the all-black Chevrolet Suburban (Executive Black SUV, maximum capacity 6 passengers). Need a different luxury model? Submit a Custom Vehicle Request below and our concierge will check availability and send a separate quotation.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/#booking-engine"
              className="px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-lg"
            >
              Book Chevrolet Suburban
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

      {/* Owned Vehicle Showcase + Custom Vehicle Request Option */}
      <section className="py-20 bg-[var(--bg-card)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] shadow-xl">
            {/* Vehicle Image */}
            <div className="lg:col-span-6 relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
              <Image
                src={OWNED_FLEET_VEHICLE.image}
                alt={OWNED_FLEET_VEHICLE.alt}
                fill
                quality={90}
                className="object-cover"
              />
            </div>

            {/* Vehicle Specs */}
            <div className="lg:col-span-6 text-left space-y-5">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                  {OWNED_FLEET_VEHICLE.category}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  {OWNED_FLEET_VEHICLE.name}
                </h2>
              </div>

              {/* Capacity Badges */}
              <div className="flex flex-wrap gap-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                  <Users className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>{OWNED_FLEET_VEHICLE.passengers}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                  <Briefcase className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>{OWNED_FLEET_VEHICLE.luggage}</span>
                </div>
              </div>

              {/* Features List */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Key Amenities &amp; Specifications:
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                  {OWNED_FLEET_VEHICLE.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 flex flex-wrap gap-4">
                <Link
                  href="/#booking-engine"
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] hover:underline"
                >
                  <span>Book Chevrolet Suburban Online</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Looking for a Different Vehicle? */}
          <CustomVehicleRequestBanner />
        </div>
      </section>

      {/* Quote Form Section */}
      <section id="quote-form" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <QuoteForm
          isAirport={false}
          defaultService="Executive Fleet Booking"
          title="Request a Flat-Rate Quote"
          subtitle="Request a quote for our owned Chevrolet Suburban or let us know if you would like us to arrange another luxury vehicle subject to availability."
        />
      </section>

      {/* FAQ Section */}
      <section className="py-20 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FaqAccordion
            items={FAQ_ITEMS}
            title="Executive Fleet FAQ"
            subtitle="Frequently asked questions regarding our owned Chevrolet Suburban, custom vehicle requests, luggage limits, and cleanliness standards."
          />
        </div>
      </section>
    </div>
  );
}
