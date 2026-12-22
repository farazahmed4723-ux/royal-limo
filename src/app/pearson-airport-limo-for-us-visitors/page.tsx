import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/pearson-airport-limo-for-us-visitors/`;

export const metadata: Metadata = {
  title: "Pearson Airport Limo for US Visitors (YYZ) | Pre-Book Toronto Black SUV – Royal Twelve Limo",
  description:
    "Flying from the USA to Toronto Pearson (YYZ)? Pre-book a private black SUV chauffeur before travel. 45 min free wait for customs, Door A T1 / Door D T3, 10% off ROYAL10.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Pearson Airport Limo for US Visitors (YYZ) | Pre-Book Toronto Black SUV – Royal Twelve Limo",
    description:
      "Trusted Toronto Pearson Airport (YYZ) black SUV chauffeur for visitors flying from the USA. Live flight tracking, 45 minutes free wait for customs, flat CAD rates & 10% off (ROYAL10).",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/toronto-pearson-t1.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pearson Airport Limo for US Visitors (YYZ) | Pre-Book Before Travel",
    description:
      "Flying from the USA to Toronto? Pre-book a private YYZ black SUV with 45 min free customs wait & 10% off (ROYAL10).",
    images: [`${SITE_URL}/images/royal12/toronto-pearson-t1.jpg`],
  },
};

export default function PearsonLimoForUsVisitorsPage() {
  return (
    <RouteSeoPageTemplate
      slug="pearson-airport-limo-for-us-visitors"
      breadcrumbLabel="Pearson Airport Limo for US Visitors"
      badgeText="USA → Toronto Pearson (YYZ) Pre-Booked Chauffeur"
      h1="Pearson Airport Limo for US Visitors Flying to Toronto"
      heroIntro="Flying into Toronto Pearson International Airport (YYZ) from New York, Chicago, Boston, Miami, Dallas, Houston, Atlanta, Los Angeles, or San Francisco? Pre-book your private executive Black SUV before you board. Royal Twelve Limo tracks your US flight in real time, includes 45 minutes free wait time for Canadian customs, and meets you curbside at Terminal 1 Door A or Terminal 3 Door D."
      heroImage="/images/royal12/toronto-pearson-t1.jpg"
      heroImageAlt="Pearson airport black SUV limo service for US visitors arriving at Toronto Pearson YYZ"
      offerHeadline="Pre-book from the USA: 10% off your first Pearson (YYZ) Black SUV ride with ROYAL10 — Mississauga within 18 km from CA$85."
      offerSubtext="Transparent flat rates in Canadian Dollars (CAD, plus 13% HST) confirmed before you fly — often significant savings in USD. Starting CA$85 fare applies to nearby Mississauga pickups/drop-offs within 18 km; Downtown Toronto, Niagara & farther areas are quoted clearly upfront with no surge pricing."
      quoteServiceName="Pearson Airport Limo for US Visitors"
      quoteTitle="Pre-Book Your Toronto Pearson (YYZ) Chauffeur Before Flying from the USA"
      quoteSubtitle="Enter your US arrival flight number and Canadian hotel or destination for a confirmed flat rate."
      sections={[
        {
          heading: "Why US Business & Leisure Travellers Pre-Book Royal Twelve Limo Before Landing in Toronto",
          paragraphs: [
            "Landing in another country without reliable local cell data, trying to figure out where rideshare apps are permitted at Pearson Airport, or facing sudden surge fares during Toronto winter weather is the last thing US visitors want after a flight. Royal Twelve Limo — a licensed Mississauga and GTA limousine company founded by Syed Kamran Ali — lets you lock in your private Black SUV chauffeur before you even leave the United States.",
            "Whether you are flying Air Canada or United into Terminal 1, or American Airlines, Delta, or WestJet into Terminal 3, your chauffeur monitors your inbound flight live from departure to touchdown. You can message us directly on WhatsApp at +1 (437) 214-9283 using Pearson's free airport Wi-Fi as soon as you land — zero international roaming headaches required.",
          ],
          bullets: [
            "45 minutes free wait time included for Canadian customs & baggage claim",
            "Easy Terminal 1 Door A and Terminal 3 Door D licensed curbside pickup",
            "WhatsApp +1 (437) 214-9283 works seamlessly over free Pearson Airport Wi-Fi",
            "Flat CAD pricing (favourable USD exchange) + 10% off first ride with ROYAL10",
          ],
        },
        {
          heading: "Direct Private Transfers to Downtown Toronto, Mississauga, Oakville & Niagara Falls",
          paragraphs: [
            "Our spacious Black SUV comfortably holds up to 6 passengers and up to 6 full-size suitcases — ideal for visiting US corporate teams attending meetings on Bay Street or conferences at the Metro Toronto Convention Centre, families visiting Toronto and Mississauga for holidays, and tourists heading straight from Pearson Airport to Niagara Falls or Niagara-on-the-Lake.",
            "Nearby Mississauga hotels and destinations within 18 km of Pearson Airport start at a flat CA$85 (plus 13% HST), while Downtown Toronto, Oakville, Brampton, Markham, and Niagara Falls transfers are quoted upfront at a locked flat rate with no hidden fees. When it is time to fly home to the US, we also handle early-morning departures directly to Terminal 1 or Terminal 3 US Pre-Clearance check-in.",
          ],
        },
        {
          heading: "Smooth Return Departures for US Customs Pre-Clearance at Pearson (YYZ)",
          paragraphs: [
            "Remember that flights from Toronto Pearson (YYZ) back to the United States clear US Customs and Border Protection (CBP) right inside Pearson Airport before boarding. We recommend scheduling your return pickup 3 hours prior to your US departure time (2.5 hours with Global Entry / NEXUS). Your Royal Twelve Limo chauffeur arrives 10 to 15 minutes early at your hotel or residence so you clear US Pre-Clearance calmly with time to spare.",
            "Rated 5.0 on Google and operating 24/7, Royal Twelve Limo gives US visitors peace of mind from touchdown to takeoff. Reserve online today or call / WhatsApp +1 (437) 214-9283 for an immediate flat rate.",
          ],
        },
      ]}
      faqs={[
        {
          question: "How do US visitors contact their chauffeur upon landing at Pearson Airport without roaming?",
          answer:
            "Toronto Pearson (YYZ) offers free high-speed airport Wi-Fi across both terminals. Simply message or call your chauffeur on WhatsApp at +1 (437) 214-9283 once you land, and proceed to Door A (Terminal 1) or Door D (Terminal 3) after collecting your bags.",
        },
        {
          question: "Is 45 minutes free wait time enough for Canadian customs at Pearson?",
          answer:
            "Yes. Your chauffeur tracks your flight's actual touchdown time and includes 45 minutes free wait time. If customs lines are unusually long, simply send us a quick WhatsApp message on airport Wi-Fi and your chauffeur stays staged for you.",
        },
        {
          question: "Are fares quoted in Canadian Dollars (CAD) or US Dollars (USD)?",
          answer:
            "All flat rates are quoted transparently in Canadian Dollars (CAD) plus 13% Ontario HST — with zero surge pricing — and first-time guests save 10% using coupon code ROYAL10.",
        },
        {
          question: "Can Royal Twelve Limo take US visitors directly from Pearson Airport to Niagara Falls?",
          answer:
            "Yes. We provide private nonstop Black SUV transfers from Pearson Airport (YYZ) to Downtown Toronto, Mississauga, Oakville, Niagara Falls, and Niagara-on-the-Lake for up to 6 passengers and 6 suitcases.",
        },
        {
          question: "How early should I schedule my return limo to Pearson for US Pre-Clearance?",
          answer:
            "Because US Customs Pre-Clearance takes place inside Toronto Pearson before departure, we recommend booking your pickup 3 hours before flight time (or 2.5 hours with Global Entry / NEXUS).",
        },
      ]}
      relatedLinks={[
        {
          href: "/pearson-to-downtown-toronto-limo/",
          label: "Pearson to Downtown Toronto Limo",
          subtext: "Direct flat-rate SUVs to Fairmont, Ritz-Carlton & Bay St",
        },
        {
          href: "/pearson-airport-to-mississauga-limo/",
          label: "Pearson Airport to Mississauga Limo",
          subtext: "CA$85 flat within 18 km + 45 min free wait",
        },
        {
          href: "/mississauga-to-pearson-airport-limo/",
          label: "Mississauga to Pearson Airport Limo",
          subtext: "On-time return departures to US Pre-Clearance",
        },
        {
          href: "/oakville-airport-limo/",
          label: "Oakville Airport Limo",
          subtext: "Private Black SUV service to Oakville & Lakeshore",
        },
        {
          href: "/brampton-airport-limo/",
          label: "Brampton Airport Limo",
          subtext: "24/7 Pearson transfers to & from Brampton",
        },
        {
          href: "/airport-limo-toronto/",
          label: "Toronto Airport Limo (YYZ & YTZ)",
          subtext: "All Toronto & GTA airport chauffeur options",
        },
      ]}
    />
  );
}
