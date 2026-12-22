import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/mississauga-to-pearson-airport-limo/`;

export const metadata: Metadata = {
  title: "Mississauga to Pearson Airport Limo (YYZ) | From CA$85 – Royal Twelve Limo",
  description:
    "Book a private Mississauga to Pearson Airport (YYZ) black SUV limo from CA$85 within 18 km + 10% off with ROYAL10. Up to 6 passengers & 6 suitcases, 24/7 dispatch.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Mississauga to Pearson Airport Limo (YYZ) | From CA$85 – Royal Twelve Limo",
    description:
      "Flat-rate black SUV chauffeur from Mississauga to Toronto Pearson Airport (YYZ) starting at CA$85 within 18 km + 10% off first ride (ROYAL10). 24/7 service.",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/hero-suburban-jet.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mississauga to Pearson Airport Limo (YYZ) | From CA$85",
    description:
      "Private Mississauga to Pearson Airport black SUV from CA$85 within 18 km + 10% off with ROYAL10. Up to 6 passengers & 6 suitcases.",
    images: [`${SITE_URL}/images/royal12/hero-suburban-jet.jpg`],
  },
};

export default function MississaugaToPearsonPage() {
  return (
    <RouteSeoPageTemplate
      slug="mississauga-to-pearson-airport-limo"
      breadcrumbLabel="Mississauga to Pearson Airport Limo"
      badgeText="Mississauga Departures → Pearson (YYZ)"
      h1="Mississauga to Pearson Airport Limo Service (YYZ)"
      heroIntro="Start your trip stress-free with a private, on-time black SUV chauffeur from anywhere in Mississauga directly to Toronto Pearson International Airport (YYZ) Terminal 1 or Terminal 3. Founded by Syed Kamran Ali, Royal Twelve Limo provides 24/7 pre-arranged departures with guaranteed flat rates and zero surge pricing."
      heroImage="/images/royal12/hero-suburban-jet.jpg"
      heroImageAlt="Mississauga airport limo black SUV chauffeur service departing for Toronto Pearson Airport YYZ"
      offerHeadline="Mississauga to Pearson Airport (YYZ) from CA$85 + 10% off your first ride (ROYAL10) — 6 passengers, one flat price."
      offerSubtext="Starting fare is for nearby/base-area Mississauga pickups within 18 km (plus 13% HST shown clearly before booking). Final flat rate is confirmed by pickup area before you book; farther areas are charged extra. No surge pricing."
      quoteServiceName="Mississauga to Pearson Airport Limo"
      quoteTitle="Book Your Mississauga to Pearson Airport (YYZ) Flat Rate"
      quoteSubtitle="Enter your Mississauga pickup neighbourhood, departure date, and airline terminal."
      sections={[
        {
          heading: "Reliable Early-Morning & 24/7 Departures from Every Mississauga Neighbourhood",
          paragraphs: [
            "Catching an early international flight out of Toronto Pearson International Airport (YYZ) should never depend on last-minute rideshare drivers cancelling at 4:00 AM or sudden winter surge multipliers. Royal Twelve Limo is a Mississauga-based executive limousine company founded by Syed Kamran Ali, operating around the clock 24/7 so your black SUV arrives 10 to 15 minutes ahead of schedule at your home, condo lobby, or corporate hotel.",
            "Whether you are departing from Square One City Centre, Cooksville, Heartland, Dixie, Rathwood, East Credit, Meadowvale, Streetsville, Erin Mills, Port Credit, Lorne Park, or Clarkson, our chauffeurs plan every route using real-time traffic telemetry along Highway 403, Highway 401, Highway 427, Dixie Road, and Airport Road. For guests who prefer the fastest express bypass during peak rush hour, optional Highway 407 ETR routing is quoted transparently upfront.",
          ],
          bullets: [
            "CA$85 flat launch fare for Mississauga pickups within 18 km (+ 13% HST)",
            "Save an extra 10% on your first ride automatically with coupon code ROYAL10",
            "Up to 6 adult passengers and up to 6 full-size suitcases in one Black SUV",
            "Chauffeur arrives 10–15 minutes early with full luggage loading assistance",
          ],
        },
        {
          heading: "Direct Departures Curbside Drop-Off at Terminal 1 & Terminal 3",
          paragraphs: [
            "Knowing your airline terminal matters when you are checking bags with family or heading straight to US Pre-Clearance. Your Royal Twelve Limo chauffeur drops you off directly at the appropriate Departures level curbside zone for Terminal 1 (Air Canada, Lufthansa, United, Emirates, Star Alliance) or Terminal 3 (WestJet, American Airlines, Delta, Air Transat, British Airways, KLM, Air France) — steps away from your airline check-in counters.",
            "Returning to Toronto later? You can also pre-book your return pickup at the same time. Every airport arrival with Royal Twelve Limo includes automated flight tracking, 45 minutes free wait time for customs and baggage claim, and licensed pre-arranged curbside staging at Terminal 1 Door A or Terminal 3 Door D.",
          ],
        },
        {
          heading: "One Flat Price for Families, Business Travelers & Heavy Luggage",
          paragraphs: [
            "Why squeeze into two separate sedans or worry about winter trunk space? Our executive Black SUV accommodates up to 6 passengers and up to 6 large suitcases plus carry-on bags for a single transparent flat rate. Families travelling during holiday peaks, Christmas week, March Break, or summer vacations love knowing the exact CAD total before stepping outside.",
            "Unlike metered cabs that tick upward on congested Highway 401 ramps, or rideshare apps that double prices during snowstorms, our pricing is locked in advance. Nearby Mississauga pickups within 18 km qualify for our CA$85 flat rate (plus 13% HST), and applying ROYAL10 takes 10% off your first booking. Pickups in farther areas outside 18 km are calculated transparently by distance before you confirm. Need an immediate same-day departure? Call or WhatsApp (437) 214-9283 anytime for instant dispatch.",
          ],
        },
      ]}
      faqs={[
        {
          question: "How much is a limo from Mississauga to Pearson Airport (YYZ)?",
          answer:
            "For Mississauga pickups within 18 km of Toronto Pearson Airport (YYZ), Royal Twelve Limo offers a flat rate of CA$85 (plus 13% HST) for up to 6 passengers and 6 suitcases. First-time riders save an additional 10% with code ROYAL10. Farther areas beyond 18 km are quoted transparently by pickup area before you book.",
        },
        {
          question: "How long does the drive from Mississauga to Pearson Airport take?",
          answer:
            "Most Mississauga neighbourhoods — including Square One, Heartland, Dixie, and Cooksville — are 12 to 22 minutes from Terminal 1 and Terminal 3 depending on Highway 401/403 traffic. Western areas such as Erin Mills, Meadowvale, Port Credit, and Clarkson typically take 20 to 30 minutes.",
        },
        {
          question: "Can I book a 3:00 AM or 4:00 AM pickup from Mississauga to Pearson?",
          answer:
            "Yes. Royal Twelve Limo operates 24 hours a day, 7 days a week. Every early-morning departure is manually confirmed by dispatch and your chauffeur stages 10 to 15 minutes prior to your pickup time.",
        },
        {
          question: "How many passengers and suitcases fit in your Black SUV?",
          answer:
            "Our flagship Black SUV comfortably seats up to 6 passengers and holds up to 6 full-size suitcases. We also offer an Executive Black option for up to 4 passengers.",
        },
        {
          question: "What if I also need a pickup when I land back at Pearson Airport?",
          answer:
            "Every airport arrival includes live flight tracking, 45 minutes free wait time, and curbside pickup at Terminal 1 Door A or Terminal 3 Door D. Call or WhatsApp (437) 214-9283 or book online anytime.",
        },
      ]}
      relatedLinks={[
        {
          href: "/pearson-airport-to-mississauga-limo/",
          label: "Pearson Airport to Mississauga Limo",
          subtext: "Arrivals at T1 Door A & T3 Door D with 45 min free wait",
        },
        {
          href: "/pearson-to-downtown-toronto-limo/",
          label: "Pearson to Downtown Toronto Limo",
          subtext: "Direct flat-rate Black SUV to Toronto hotels & Bay St",
        },
        {
          href: "/brampton-airport-limo/",
          label: "Brampton Airport Limo",
          subtext: "24/7 flat-rate Pearson transfers from Brampton",
        },
        {
          href: "/oakville-airport-limo/",
          label: "Oakville Airport Limo",
          subtext: "Executive QEW/403 transfers to YYZ & YTZ",
        },
        {
          href: "/pearson-airport-limo-for-us-visitors/",
          label: "Pearson Airport Limo for US Visitors",
          subtext: "Pre-book from the USA before landing in Toronto",
        },
        {
          href: "/airport-limo-toronto/",
          label: "Toronto Airport Limo (YYZ & YTZ)",
          subtext: "All GTA airport chauffeur transfers",
        },
      ]}
    />
  );
}
