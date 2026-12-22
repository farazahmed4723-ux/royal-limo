import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/oakville-airport-limo/`;

export const metadata: Metadata = {
  title: "Oakville Airport Limo to Pearson (YYZ) | Executive Black SUV – Royal Twelve Limo",
  description:
    "Private Oakville airport limo to Toronto Pearson (YYZ) & Billy Bishop (YTZ). Up to 6 passengers & 6 suitcases, 45 min free wait, 10% off first ride (ROYAL10). 24/7.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Oakville Airport Limo to Pearson (YYZ) | Executive Black SUV – Royal Twelve Limo",
    description:
      "Chauffeured Black SUV from Oakville (Lakeshore, Bronte, Glen Abbey, Joshua Creek) to Pearson Airport (YYZ). 45 minutes free arrival wait & 10% off with ROYAL10.",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/mississauga-gta-night.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Oakville Airport Limo to Pearson (YYZ) | Black SUV",
    description:
      "Flat-rate Oakville to Pearson Airport black SUV for up to 6 passengers & 6 suitcases. 45 min free wait + 10% off (ROYAL10).",
    images: [`${SITE_URL}/images/royal12/mississauga-gta-night.jpg`],
  },
};

export default function OakvilleAirportLimoPage() {
  return (
    <RouteSeoPageTemplate
      slug="oakville-airport-limo"
      breadcrumbLabel="Oakville Airport Limo"
      badgeText="Oakville & Halton ↔ Pearson (YYZ)"
      h1="Oakville Airport Limo & Black SUV Service to Pearson (YYZ)"
      heroIntro="Experience refined, punctual black SUV airport transportation connecting Oakville with Toronto Pearson International Airport (YYZ), Billy Bishop (YTZ), and private FBO jet terminals. Founded by Syed Kamran Ali, Royal Twelve Limo delivers 24/7 executive chauffeur service with confirmed flat rates, 45 minutes free wait time on arrivals, and 10% off your first ride."
      heroImage="/images/royal12/mississauga-gta-night.jpg"
      heroImageAlt="Mississauga airport limo and Oakville black SUV chauffeur service to Toronto Pearson Airport"
      offerHeadline="Oakville ↔ Pearson Airport (YYZ) Flat-Rate Black SUV + 10% off your first ride (ROYAL10) — up to 6 passengers, one flat price."
      offerSubtext="Final flat rate is confirmed by pickup area before you book (plus 13% HST shown clearly; nearby Mississauga pickups within 18 km start from CA$85, Oakville & farther areas calculated transparently upfront). No surge pricing."
      quoteServiceName="Oakville Airport Limo"
      quoteTitle="Book Your Oakville Airport Limo Flat Rate"
      quoteSubtitle="Enter your Oakville pickup address, date, and flight number for a guaranteed flat rate."
      sections={[
        {
          heading: "Executive Door-to-Door Chauffeur Service Across Every Oakville Community",
          paragraphs: [
            "From Old Oakville and Downtown Lakeshore to Bronte Harbour, Glen Abbey, Joshua Creek, River Oaks, West Oak Trails, Clearview, and Ford Drive, Oakville residents and corporate executives expect quiet reliability when travelling to Pearson Airport. Royal Twelve Limo stages your immaculate Black SUV 10 to 15 minutes before pickup so every morning flight or international departure begins calmly.",
            "Our chauffeurs know the QEW, Highway 403, Highway 427, and Highway 407 ETR corridors inside out. When QEW traffic slows near Mississauga during weekday peaks, our online booking engine lets you compare the toll-free Standard Route alongside an optional Highway 407 ETR Express Route with estimated time savings and official toll transparency shown upfront.",
          ],
          bullets: [
            "Up to 6 passengers and up to 6 full-size suitcases in one Black SUV",
            "Save 10% on your first Oakville ride with coupon code ROYAL10",
            "45 minutes free wait time + automated flight tracking for YYZ arrivals",
            "Pre-arranged curbside pickup at Terminal 1 Door A and Terminal 3 Door D",
          ],
        },
        {
          heading: "Why Oakville Families & Corporate Travellers Choose Royal Twelve Limo",
          paragraphs: [
            "Driving yourself to Pearson Airport from Oakville means paying steep daily terminal parking fees, clearing snow off your car after a winter trip, and battling QEW traffic while jet-lagged. With Royal Twelve Limo, your personal chauffeur handles every suitcase, monitors your return flight in real time, and awaits you curbside at Terminal 1 Door A or Terminal 3 Door D.",
            "We also provide private aviation FBO transfers at Toronto Pearson (Skyservice, Signature Flight Support, Chartright) and executive point-to-point trips from Oakville into Toronto's Bay Street Financial District. Every booking comes with a clear itemized CAD receipt including 13% Ontario HST and zero surge pricing.",
          ],
        },
        {
          heading: "24/7 Dispatch with Direct Founder Oversight",
          paragraphs: [
            "Founded by Syed Kamran Ali and holding a 5.0 rating on Google, Royal Twelve Limo is a dedicated Mississauga and GTA limousine service built on punctuality, spotless vehicles, and discreet hospitality. Calculate your flat Oakville fare online anytime on our homepage, or call / WhatsApp (437) 214-9283 for urgent or same-day airport pickups.",
          ],
        },
      ]}
      faqs={[
        {
          question: "How long is the airport limo ride from Oakville to Pearson Airport (YYZ)?",
          answer:
            "Most Oakville neighbourhoods are 25 to 35 minutes from Toronto Pearson Airport (YYZ) via the QEW/403 and Highway 427 in normal traffic, or faster via optional Highway 407 ETR during weekday rush hours.",
        },
        {
          question: "How many people and bags fit in the Oakville airport Black SUV?",
          answer:
            "Our flagship Black SUV comfortably seats up to 6 passengers and carries up to 6 full-size suitcases for one flat fare. We also offer an Executive Black option for up to 4 passengers.",
        },
        {
          question: "Does Royal Twelve Limo include free wait time for arrivals back to Oakville?",
          answer:
            "Yes. All airport arrivals include real-time flight tracking and 45 minutes free wait time, with curbside pickup at Terminal 1 Door A or Terminal 3 Door D.",
        },
        {
          question: "Can I choose between the QEW/403 route and Highway 407 Express?",
          answer:
            "Yes. Our live online calculator shows both the toll-free Standard Route and optional 407 Express Route with transparent toll estimates whenever Highway 407 saves meaningful time.",
        },
        {
          question: "How do I book an urgent or same-day Oakville airport pickup?",
          answer:
            "For urgent or same-day pickups, call or WhatsApp (437) 214-9283 for an immediate flat rate, or reserve online 24/7 on our homepage.",
        },
      ]}
      relatedLinks={[
        {
          href: "/mississauga-to-pearson-airport-limo/",
          label: "Mississauga to Pearson Airport Limo",
          subtext: "CA$85 flat within 18 km + 10% off first ride",
        },
        {
          href: "/pearson-airport-to-mississauga-limo/",
          label: "Pearson Airport to Mississauga Limo",
          subtext: "YYZ arrivals at T1 Door A & T3 Door D",
        },
        {
          href: "/brampton-airport-limo/",
          label: "Brampton Airport Limo",
          subtext: "24/7 flat-rate Brampton ↔ Pearson SUVs",
        },
        {
          href: "/pearson-to-downtown-toronto-limo/",
          label: "Pearson to Downtown Toronto Limo",
          subtext: "Direct flat-rate SUVs to Toronto hotels & Bay St",
        },
        {
          href: "/pearson-airport-limo-for-us-visitors/",
          label: "Pearson Airport Limo for US Visitors",
          subtext: "Pre-arranged YYZ pickups for US travellers",
        },
        {
          href: "/corporate-limo/",
          label: "Corporate Limo Service",
          subtext: "Executive meetings & Bay Street transfers",
        },
      ]}
    />
  );
}
