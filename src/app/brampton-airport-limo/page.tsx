import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/brampton-airport-limo/`;

export const metadata: Metadata = {
  title: "Brampton Airport Limo to Pearson (YYZ) | 24/7 Black SUV – Royal Twelve Limo",
  description:
    "Reliable Brampton airport limo to Toronto Pearson (YYZ) & Billy Bishop (YTZ). Spacious black SUV for up to 6 passengers & 6 suitcases, 45 min free wait & 10% off ROYAL10.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Brampton Airport Limo to Pearson (YYZ) | 24/7 Black SUV – Royal Twelve Limo",
    description:
      "Flat-rate black SUV chauffeur connecting Brampton and Toronto Pearson Airport (YYZ). Up to 6 passengers & 6 suitcases, live flight tracking & 10% off first ride (ROYAL10).",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/hero-suburban-jet.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Brampton Airport Limo to Pearson (YYZ) | Black SUV",
    description:
      "24/7 flat-rate Brampton to Pearson Airport black SUV. Up to 6 passengers, 45 min free arrival wait, 10% off with ROYAL10.",
    images: [`${SITE_URL}/images/royal12/hero-suburban-jet.jpg`],
  },
};

export default function BramptonAirportLimoPage() {
  return (
    <RouteSeoPageTemplate
      slug="brampton-airport-limo"
      breadcrumbLabel="Brampton Airport Limo"
      badgeText="Brampton ↔ Pearson Airport (YYZ)"
      h1="Brampton Airport Limo Service to Toronto Pearson (YYZ)"
      heroIntro="Enjoy punctual, private black SUV airport transfers between Brampton and Toronto Pearson International Airport (YYZ) or Billy Bishop (YTZ). Founded by Syed Kamran Ali, Royal Twelve Limo serves every Brampton neighbourhood 24/7 with flat-rate pricing, 45 minutes free wait time on arrivals, and seating for up to 6 passengers and 6 suitcases."
      heroImage="/images/royal12/hero-suburban-jet.jpg"
      heroImageAlt="Pearson airport black SUV limo serving Brampton and Mississauga travellers 24/7"
      offerHeadline="Brampton ↔ Pearson (YYZ) Flat-Rate Black SUV + 10% off your first ride (ROYAL10) — up to 6 passengers, one flat price."
      offerSubtext="Final flat rate is confirmed transparently by pickup area before you book (plus 13% HST; nearby Mississauga pickups within 18 km start from CA$85, farther Brampton areas calculated clearly upfront). No surge pricing."
      quoteServiceName="Brampton Airport Limo"
      quoteTitle="Get Your Brampton Airport Limo Flat-Rate Quote"
      quoteSubtitle="Enter your Brampton pickup address, travel date, and flight number."
      sections={[
        {
          heading: "Fast, Punctual Airport Pickups Across All Brampton Neighbourhoods",
          paragraphs: [
            "Located just north of Toronto Pearson International Airport (YYZ), Brampton travellers rely on quick, dependable highway access via Highway 410, Highway 407 ETR, Airport Road, and Steeles Avenue. Royal Twelve Limo provides dedicated 24/7 chauffeured Black SUV service across Bramalea, Heart Lake, Mount Pleasant, Springdale, Castlemore, Gore Meadows, Downtown Brampton, Credit Valley, Sheridan, and Fletcher's Meadow.",
            "Whether your family is departing on an early-morning international flight to Europe, the US, or South Asia, or returning home with full check-in luggage, our chauffeurs arrive 10 to 15 minutes early at your driveway — no last-minute cancellations and no winter surge pricing.",
          ],
          bullets: [
            "Up to 6 passengers & up to 6 large suitcases in one spacious Black SUV",
            "10% off your first booking automatically with promo code ROYAL10",
            "45 minutes free wait time + real-time flight tracking on Pearson arrivals",
            "Direct curbside pickup at Terminal 1 Door A and Terminal 3 Door D",
          ],
        },
        {
          heading: "Built for Brampton Families & International Travellers with Extra Luggage",
          paragraphs: [
            "International trips from Brampton almost always mean multiple full-size suitcases, carry-ons, and family members travelling together. Standard taxis and compact rideshares simply cannot fit 5 or 6 passengers alongside 6 large bags. Our flagship Black SUV is specifically chosen for spacious cargo volume, three-row comfort, tri-zone climate control, and quiet leather interiors.",
            "On your return flight into Pearson Airport (YYZ), we track your landing live and include 45 minutes free wait time so you can clear customs and collect every suitcase calmly. Once outside at Terminal 1 Door A or Terminal 3 Door D, your chauffeur loads your luggage and takes you straight home to Brampton via the fastest available route — with optional Highway 407 ETR express routing clearly priced upfront when it saves time.",
          ],
        },
        {
          heading: "Transparent Flat Rates with Zero Surge Pricing",
          paragraphs: [
            "With Royal Twelve Limo, every Brampton airport transfer is confirmed at a clear flat rate (plus 13% HST) before you travel. You can calculate your exact route instantly on our homepage quote engine or apply coupon code ROYAL10 for 10% off your first ride.",
            "Need an urgent or same-day airport pickup in Brampton? Call or WhatsApp (437) 214-9283 anytime — our 24/7 dispatch responds immediately.",
          ],
        },
      ]}
      faqs={[
        {
          question: "How far is Brampton from Toronto Pearson International Airport (YYZ)?",
          answer:
            "Depending on your neighbourhood, Brampton is roughly 15 to 28 minutes from Pearson Airport via Highway 410 South, Airport Road, or Highway 407 ETR. Bramalea and South Brampton are often under 18 minutes away.",
        },
        {
          question: "How many passengers and suitcases fit in your Brampton airport SUV?",
          answer:
            "Our Black SUV fits up to 6 passengers and up to 6 full-size suitcases for one flat rate, making it ideal for Brampton families and international travel.",
        },
        {
          question: "Do you include free wait time when picking up from Pearson Airport to Brampton?",
          answer:
            "Yes. Every airport arrival includes automated flight tracking and 45 minutes free wait time, with curbside pickup at Terminal 1 Door A or Terminal 3 Door D.",
        },
        {
          question: "Can I use the 10% first-ride coupon on Brampton airport rides?",
          answer:
            "Yes. Enter coupon code ROYAL10 in our booking calculator (or mention it when calling) to save 10% on your first ride.",
        },
        {
          question: "Do you operate 24/7 for overnight and early-morning flights from Brampton?",
          answer:
            "Yes. Royal Twelve Limo operates 24/7 including 2:00 AM–5:00 AM departures and late-night arrivals. Call or WhatsApp (437) 214-9283 for urgent same-day bookings.",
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
          subtext: "Arrivals at T1 Door A & T3 Door D with 45 min free wait",
        },
        {
          href: "/oakville-airport-limo/",
          label: "Oakville Airport Limo",
          subtext: "Luxury black SUV transfers between Oakville & YYZ",
        },
        {
          href: "/pearson-to-downtown-toronto-limo/",
          label: "Pearson to Downtown Toronto Limo",
          subtext: "Direct executive transfers to Toronto hotels & Bay St",
        },
        {
          href: "/pearson-airport-limo-for-us-visitors/",
          label: "Pearson Airport Limo for US Visitors",
          subtext: "Pre-book Pearson pickup before flying from the US",
        },
        {
          href: "/airport-limo-toronto/",
          label: "Toronto Airport Limo (YYZ & YTZ)",
          subtext: "GTA-wide Pearson & Billy Bishop chauffeur service",
        },
      ]}
    />
  );
}
