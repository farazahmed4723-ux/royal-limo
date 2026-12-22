import Image from "next/image";
import Link from "next/link";
import {
  Plane,
  Clock,
  Phone,
  MessageCircle,
  ChevronRight,
  Star,
  ShieldCheck,
  Luggage,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import QuoteForm from "./QuoteForm";
import FaqAccordion, { FaqItem } from "./FaqAccordion";

export interface RouteSectionBlock {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface RouteSeoPageProps {
  slug: string;
  breadcrumbLabel: string;
  badgeText: string;
  h1: string;
  heroIntro: string;
  heroImage: string;
  heroImageAlt: string;
  offerHeadline: string;
  offerSubtext: string;
  quoteServiceName: string;
  quoteTitle: string;
  quoteSubtitle: string;
  sections: RouteSectionBlock[];
  faqs: FaqItem[];
  relatedLinks: { href: string; label: string; subtext: string }[];
}

const SITE_URL = "https://royaltwelvelimo.com";

export default function RouteSeoPageTemplate({
  slug,
  breadcrumbLabel,
  badgeText,
  h1,
  heroIntro,
  heroImage,
  heroImageAlt,
  offerHeadline,
  offerSubtext,
  quoteServiceName,
  quoteTitle,
  quoteSubtitle,
  sections,
  faqs,
  relatedLinks,
}: RouteSeoPageProps) {
  const canonicalUrl = `${SITE_URL}/${slug}/`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Mississauga Airport Limo",
        item: `${SITE_URL}/mississauga-airport-limo/`,
      },
      { "@type": "ListItem", position: 3, name: breadcrumbLabel, item: canonicalUrl },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#localbusiness`,
    name: "Royal Twelve Limo",
    url: SITE_URL,
    founder: { "@type": "Person", name: "Syed Kamran Ali" },
    telephone: "+1-437-214-9283",
    email: "royaltwelve.ca@gmail.com",
    logo: `${SITE_URL}/images/royal12/royal12-logo.png`,
    image: `${SITE_URL}/images/royal12/hero-suburban-jet.jpg`,
    sameAs: ["https://share.google/j0cXTFZLTm44vZAEy"],
    areaServed: [
      { "@type": "City", name: "Mississauga" },
      { "@type": "City", name: "Toronto" },
      { "@type": "AdministrativeArea", name: "Greater Toronto Area" },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "00:00",
        closes: "23:59",
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] pt-28 pb-24 transition-colors duration-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] pb-16 pt-8">
        <div className="absolute inset-0 z-0 opacity-20 dark:opacity-30 pointer-events-none">
          <Image
            src={heroImage}
            alt={heroImageAlt}
            fill
            priority
            sizes="100vw"
            quality={85}
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-primary)]/80 via-[var(--bg-primary)]/95 to-[var(--bg-primary)]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-[var(--accent-gold)] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3" />
            <Link
              href="/mississauga-airport-limo/"
              className="hover:text-[var(--accent-gold)] transition-colors"
            >
              Mississauga Airport Limo
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[var(--accent-gold)] font-medium">{breadcrumbLabel}</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <Plane className="w-3.5 h-3.5" />
            <span>{badgeText}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] tracking-tight max-w-4xl leading-[1.1]">
            {h1}
          </h1>

          <p className="text-sm sm:text-lg text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            {heroIntro}
          </p>

          {/* Highlighted Flat-Rate & Trust Offer Box */}
          <div className="max-w-2xl rounded-2xl bg-[var(--accent-gold)]/10 border border-[var(--accent-gold)]/45 p-4 sm:p-5 shadow-lg space-y-2">
            <p className="text-sm sm:text-base font-bold text-[var(--accent-gold)] leading-snug">
              {offerHeadline.replace(/6 passengers/gi, "6\u00A0passengers")}
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{offerSubtext}</p>
            <div className="pt-2 border-t border-[var(--accent-gold)]/25 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-500">
                <Clock className="w-3.5 h-3.5" />
                <span>45 minutes free wait time for airport arrivals</span>
              </span>
              <a
                href="https://g.page/r/CQYyYgEgZId3EBM/review"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors"
              >
                <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623]" />
                <span>5.0 rating on Google</span>
                <span className="text-[var(--accent-gold)] underline text-[11px]">Reviews</span>
              </a>
            </div>
          </div>

          {/* Primary CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/#booking-quote-engine"
              className="px-6 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-lg inline-flex items-center gap-2"
            >
              <span>Calculate Flat Rate Online</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="tel:+14372149283"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
            >
              <Phone className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>Call (437) 214-9283</span>
            </a>
            <a
              href="https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20would%20like%20a%20flat-rate%20airport%20transfer%20quote."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-600/15 border border-emerald-500/40 text-emerald-500 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp 24/7</span>
            </a>
          </div>
        </div>
      </section>

      {/* Core Service Highlights Strip */}
      <section className="py-12 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-5 text-left">
          <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2">
            <Plane className="w-5 h-5 text-[var(--accent-gold)]" />
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Live Flight Tracking + 45 Min Free Wait
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              We monitor your YYZ arrival in real time and include 45 minutes free wait time for customs and baggage claim.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2">
            <Luggage className="w-5 h-5 text-[var(--accent-gold)]" />
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Up to 6 Passengers &amp; 6 Suitcases
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Spacious executive Black SUVs built for families, corporate teams, and international luggage — one flat price.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2">
            <MapPin className="w-5 h-5 text-[var(--accent-gold)]" />
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Terminal 1 Door A &amp; Terminal 3 Door D
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Pre-arranged licensed curbside pickup at official Pearson limousine posts, plus optional indoor meet-and-greet.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2">
            <ShieldCheck className="w-5 h-5 text-[var(--accent-gold)]" />
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Founded by Syed Kamran Ali
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Direct 24/7 dispatch accountability, commercial livery insurance, and transparent flat rates with zero surge pricing.
            </p>
          </div>
        </div>
      </section>

      {/* Quote Form Section (Positioned Near Top for Fast Mobile & Desktop Conversion) */}
      <section id="quote-form" className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <QuoteForm
          isAirport={true}
          defaultService={quoteServiceName}
          title={quoteTitle}
          subtitle={quoteSubtitle}
        />
      </section>

      {/* Detailed Local Content Sections (600+ Words) */}
      <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-left">
        {sections.map((section, idx) => (
          <article key={idx} className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {section.heading}
            </h2>
            <div className="space-y-3.5 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {section.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {section.bullets.map((b, bIdx) => (
                  <li
                    key={bIdx}
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-gold)] flex-shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </section>

      {/* FAQ Section */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-left">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)]">
            Route &amp; Airport FAQ
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            Frequently Asked Questions
          </h2>
        </div>
        <FaqAccordion items={faqs} />
      </section>

      {/* Internal Linking Section */}
      <section className="pt-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Explore More GTA Airport Limo Routes
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Book online on our homepage or explore our dedicated Pearson Airport (YYZ) city routes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/#booking-quote-engine"
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider gold-button"
              >
                Homepage Booking
              </Link>
              <Link
                href="/mississauga-airport-limo/"
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider gold-button-outline"
              >
                Mississauga Airport Limo
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {relatedLinks.map((lnk) => (
              <Link
                key={lnk.href}
                href={lnk.href}
                className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] transition-colors group space-y-1"
              >
                <div className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] flex items-center justify-between gap-2">
                  <span>{lnk.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0" />
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">{lnk.subtext}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
