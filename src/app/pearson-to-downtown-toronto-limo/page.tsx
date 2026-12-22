import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/pearson-to-downtown-toronto-limo/`;

export const metadata: Metadata = {
  title: "Pearson to Downtown Toronto Limo (YYZ) | Flat-Rate Black SUV – Royal Twelve Limo",
  description:
    "Executive Pearson Airport (YYZ) to Downtown Toronto black SUV limo. Up to 6 passengers & 6 suitcases, 45 min free wait, 10% off first ride (ROYAL10). 24/7 dispatch.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Pearson to Downtown Toronto Limo (YYZ) | Flat-Rate Black SUV – Royal Twelve Limo",
    description:
      "Direct flat-rate black SUV chauffeur from Toronto Pearson Airport (YYZ) to Downtown Toronto hotels, Bay Street & Yorkville. 45 minutes free wait time & 10% off (ROYAL10).",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/fairmont-royal-york-night.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pearson to Downtown Toronto Limo (YYZ) | Black SUV",
    description:
      "Flat-rate Pearson (YYZ) to Downtown Toronto black SUV for up to 6 passengers. 45 min free wait + 10% off first ride (ROYAL10).",
    images: [`${SITE_URL}/images/royal12/fairmont-royal-york-night.jpg`],
  },
};

export default function PearsonToDowntownTorontoPage() {
  return (
    <RouteSeoPageTemplate
      slug="pearson-to-downtown-toronto-limo"
      breadcrumbLabel="Pearson to Downtown Toronto Limo"
      badgeText="Pearson (YYZ) ↔ Downtown Toronto"
      h1="Pearson Airport to Downtown Toronto Limo Service"
      heroIntro="Travel directly from Toronto Pearson International Airport (YYZ) to Downtown Toronto hotels, Bay Street offices, Yorkville, and the Entertainment District in a private executive Black SUV. Royal Twelve Limo delivers 24/7 flight-tracked chauffeur transfers with 45 minutes free wait time, guaranteed flat rates, and zero surge pricing."
      heroImage="/images/royal12/fairmont-royal-york-night.jpg"
      heroImageAlt="Toronto limo service black SUV parked outside luxury Downtown Toronto hotel from Pearson Airport"
      offerHeadline="10% off your first Pearson ↔ Downtown Toronto Black SUV transfer with code ROYAL10 — up to 6 passengers, one flat price."
      offerSubtext="Transparent flat-rate pricing confirmed before you book (plus 13% HST shown clearly). Nearby Mississauga pickups within 18 km start from CA$85; Downtown Toronto & farther areas are calculated cleanly upfront with zero surge pricing."
      quoteServiceName="Pearson to Downtown Toronto Limo"
      quoteTitle="Get Your Flat Rate: Pearson Airport (YYZ) ↔ Downtown Toronto"
      quoteSubtitle="Enter your Toronto hotel, office, or condo address plus your flight number for instant dispatch."
      sections={[
        {
          heading: "Seamless Direct Chauffeur Service from YYZ to Every Downtown Toronto Hotel & Office",
          paragraphs: [
            "Navigating Highway 427 and the Gardiner Expressway after a flight is stressful enough without dealing with surge pricing, cramped backseats, or dragging luggage onto train platforms in winter snow. Royal Twelve Limo provides door-to-door executive black SUV transfers between Toronto Pearson International Airport (YYZ) and every major Downtown Toronto destination.",
            "We serve the Fairmont Royal York, The Ritz-Carlton Toronto, Four Seasons Hotel Yorkville, Shangri-La Toronto, St. Regis Toronto, Bisha Hotel, Hotel X, Harbourfront residences, Metro Toronto Convention Centre, and all Bay Street Financial District towers. Whether you are arriving solo for a board meeting or travelling as a family of six with six large suitcases, your chauffeur handles every bag and delivers a whisper-quiet cabin with bottled water and device charging.",
          ],
          bullets: [
            "45 minutes free wait time + real-time flight tracking on all YYZ arrivals",
            "Licensed curbside pickup at Terminal 1 Door A and Terminal 3 Door D",
            "Up to 6 passengers & 6 full-size suitcases in one executive Black SUV",
            "Save 10% on your first booking automatically with coupon code ROYAL10",
          ],
        },
        {
          heading: "Smart Routing Around Gardiner Expressway & Highway 401 Congestion",
          paragraphs: [
            "Travel time between Pearson Airport and Downtown Toronto averages 25 to 35 minutes in clear traffic, and 40 to 55 minutes during weekday rush hours or major downtown events at Scotiabank Arena and Rogers Centre. Our licensed GTA chauffeurs monitor live traffic along Highway 427, the Gardiner Expressway, Lake Shore Boulevard, and Highway 401 so you always take the smoothest, most reliable corridor.",
            "Because Royal Twelve Limo charges a confirmed flat rate (plus 13% HST), you never pay extra if downtown construction or rush-hour congestion slows down the highway. What you confirm before your trip is exactly what you pay — with itemized receipts ready for corporate expense reporting.",
          ],
        },
        {
          heading: "Ideal for Corporate Executives, Families & Return Departures to YYZ",
          paragraphs: [
            "Founded by Syed Kamran Ali and rated 5.0 on Google, Royal Twelve Limo combines boutique personal accountability with 24/7 commercial dispatch. Need to head straight from Pearson Airport to a Bay Street presentation, or schedule an early 5:00 AM hotel lobby pickup back to Terminal 1 or Terminal 3? We personally review every itinerary so your chauffeur is staged 10 to 15 minutes early.",
            "For urgent or same-day airport pickups into or out of Downtown Toronto, call or WhatsApp (437) 214-9283 anytime for an immediate flat rate.",
          ],
        },
      ]}
      faqs={[
        {
          question: "How long does it take from Pearson Airport (YYZ) to Downtown Toronto by limo?",
          answer:
            "In normal traffic, the drive takes 25 to 35 minutes via Highway 427 and the Gardiner Expressway. During peak weekday rush hours or major downtown events, allow 40 to 55 minutes. Your flat rate never increases due to traffic.",
        },
        {
          question: "Where will my chauffeur meet me at Pearson Airport?",
          answer:
            "Your chauffeur tracks your flight in real time, includes 45 minutes free wait time, and picks you up curbside at the Pre-Arranged Limousine Post — Door A at Terminal 1 or Door D at Terminal 3. Optional indoor Meet & Greet is also available.",
        },
        {
          question: "Does the flat rate cover all passengers and luggage?",
          answer:
            "Yes. One flat Black SUV fare covers up to 6 passengers and up to 6 full-size suitcases — no per-person charges and no surge pricing. First-time riders save 10% with coupon code ROYAL10.",
        },
        {
          question: "Do you provide itemized receipts for corporate travel expenses?",
          answer:
            "Yes. Every reservation includes a clear itemized invoice displaying the flat ride fare, 10% first-ride coupon (if applied), and 13% Ontario HST for corporate reimbursement.",
        },
        {
          question: "Can I also book a Downtown Toronto hotel pickup back to Pearson Airport?",
          answer:
            "Absolutely. We offer 24/7 hotel and condo departures from Downtown Toronto, Yorkville, King West, and Harbourfront directly to Terminal 1 or Terminal 3 Departures curbside.",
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
          subtext: "T1 Door A & T3 Door D curbside pickups to Mississauga",
        },
        {
          href: "/pearson-airport-limo-for-us-visitors/",
          label: "Pearson Airport Limo for US Visitors",
          subtext: "Pre-book your Toronto airport SUV before flying from the US",
        },
        {
          href: "/corporate-limo/",
          label: "Corporate Limo Toronto",
          subtext: "Bay Street roadshows & executive delegations",
        },
        {
          href: "/airport-limo-toronto/",
          label: "Toronto Airport Limo (YYZ & YTZ)",
          subtext: "Pearson & Billy Bishop airport transfers",
        },
        {
          href: "/oakville-airport-limo/",
          label: "Oakville Airport Limo",
          subtext: "Executive QEW transfers to YYZ & Downtown",
        },
      ]}
    />
  );
}
