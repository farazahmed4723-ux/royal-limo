import type { Metadata } from "next";
import RouteSeoPageTemplate from "@/components/RouteSeoPageTemplate";

const SITE_URL = "https://royaltwelvelimo.com";
const PAGE_URL = `${SITE_URL}/pearson-airport-to-mississauga-limo/`;

export const metadata: Metadata = {
  title: "Pearson Airport to Mississauga Limo | T1 Door A & T3 Door D – Royal Twelve Limo",
  description:
    "Pre-arranged Pearson Airport (YYZ) to Mississauga black SUV limo from CA$85 within 18 km + 10% off (ROYAL10). Live flight tracking & 45 minutes free wait time.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Pearson Airport to Mississauga Limo | T1 Door A & T3 Door D – Royal Twelve Limo",
    description:
      "Land smoothly at YYZ with live flight tracking, 45 minutes free wait time, and Terminal 1 Door A / Terminal 3 Door D curbside pickup to Mississauga from CA$85.",
    url: PAGE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [{ url: `${SITE_URL}/images/royal12/toronto-pearson-t1.jpg`, width: 1920, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pearson Airport to Mississauga Limo | 45 Min Free Wait",
    description:
      "YYZ Terminal 1 Door A & Terminal 3 Door D black SUV pickup to Mississauga from CA$85 within 18 km + 10% off (ROYAL10).",
    images: [`${SITE_URL}/images/royal12/toronto-pearson-t1.jpg`],
  },
};

export default function PearsonToMississaugaPage() {
  return (
    <RouteSeoPageTemplate
      slug="pearson-airport-to-mississauga-limo"
      breadcrumbLabel="Pearson Airport to Mississauga Limo"
      badgeText="Pearson Arrivals (YYZ) → Mississauga"
      h1="Pearson Airport to Mississauga Limo & Black SUV Pickup"
      heroIntro="Skip long taxi queues and crowded rideshare zones after landing at Toronto Pearson International Airport (YYZ). Royal Twelve Limo tracks your inbound flight in real time, includes 45 minutes free wait time, and meets you curbside at Terminal 1 Door A or Terminal 3 Door D for a smooth ride home to Mississauga."
      heroImage="/images/royal12/toronto-pearson-t1.jpg"
      heroImageAlt="Pearson airport black SUV limo pickup at Toronto Pearson Terminal 1 for Mississauga arrivals"
      offerHeadline="Pearson Airport (YYZ) to Mississauga from CA$85 + 10% off your first ride (ROYAL10) — 6 passengers, one flat price."
      offerSubtext="Starting fare is for nearby/base-area Mississauga drop-offs within 18 km (plus 13% HST). Final flat rate is confirmed by destination area before you book; farther areas are charged extra. No surge pricing."
      quoteServiceName="Pearson Airport to Mississauga Limo"
      quoteTitle="Reserve Your Pearson Airport (YYZ) Arrival Pickup to Mississauga"
      quoteSubtitle="Include your flight number so your chauffeur tracks your landing and waits curbside."
      sections={[
        {
          heading: "How Pre-Arranged Pickup Works at Terminal 1 Door A & Terminal 3 Door D",
          paragraphs: [
            "Arriving at Canada's busiest airport can feel chaotic after a long domestic or international flight — especially during winter weather or holiday travel weeks. When you pre-book with Royal Twelve Limo, your chauffeur monitors your exact tail number and landing status from takeoff to touchdown, adjusting automatically whether your plane lands 30 minutes early or gets delayed by hours.",
            "Every airport arrival includes 45 minutes free wait time from touchdown so you never feel rushed clearing Canada Border Services Agency (CBSA) customs or waiting at the luggage carousel. Once you have collected your bags, step outside to the official Pre-Arranged Limousine Post — Door A at Terminal 1 or Door D at Terminal 3 — and message or call your chauffeur at (437) 214-9283. Your warm, spotless Black SUV pulls curbside within minutes.",
          ],
          bullets: [
            "Official GTAA pre-arranged curbside pickup: Door A (Terminal 1) & Door D (Terminal 3)",
            "45 minutes free wait time included on every airport arrival",
            "Optional indoor Meet & Greet inside the Arrivals Hall with personalized name sign",
            "Direct SMS, WhatsApp, and phone contact with your dedicated chauffeur",
          ],
        },
        {
          heading: "Flat-Rate Transfers to Every Mississauga Home, Condo & Corporate Hotel",
          paragraphs: [
            "Whether you are heading back to your residence in Square One, Heartland, Erin Mills, Streetsville, Meadowvale, Cooksville, Port Credit, Mineola, or Clarkson — or checking into a Mississauga business hotel near Airport Corporate Centre, Hurontario Street, or Burnhamthorpe Road — Royal Twelve Limo guarantees one clear flat fare before you land.",
            "Destinations in Mississauga within 18 km of Pearson Airport qualify for our CA$85 flat rate (plus 13% HST), and first-time guests automatically receive 10% off with coupon code ROYAL10. Drop-offs farther than 18 km are quoted transparently upfront with zero traffic meters and zero surge pricing. Our spacious Black SUV comfortably fits up to 6 passengers and up to 6 suitcases — ideal for returning families, winter coats, golf bags, and international luggage.",
          ],
        },
        {
          heading: "Why Mississauga Residents Trust Royal Twelve Limo",
          paragraphs: [
            "Founded by Syed Kamran Ali and rated 5.0 on Google, Royal Twelve Limo operates out of Mississauga with genuine local knowledge and personal accountability. You are never assigned an anonymous gig driver who might cancel when airport traffic backs up along Highway 401 or Silver Dart Drive.",
            "From complimentary bottled water and climate-controlled leather seating to late-night 2:00 AM red-eye arrivals, every detail is handled by our 24/7 dispatch team. Need an urgent pickup right after landing? Call or WhatsApp (437) 214-9283 for immediate flat-rate availability.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Where do I meet my Royal Twelve Limo chauffeur at Pearson Airport?",
          answer:
            "After collecting your luggage, proceed to the designated Pre-Arranged Limousine Post at Door A (Terminal 1) or Door D (Terminal 3) and call or message your chauffeur. Indoor Meet & Greet inside the Arrivals Hall is also available upon request.",
        },
        {
          question: "How much free wait time is included for Pearson Airport arrivals?",
          answer:
            "Every Pearson Airport arrival includes 45 minutes free wait time plus automated live flight tracking, so early landings or flight delays are handled seamlessly at no extra stress.",
        },
        {
          question: "What is the flat rate from Pearson Airport (YYZ) to Mississauga?",
          answer:
            "Mississauga destinations within 18 km of Pearson Airport start at CA$85 flat (plus 13% HST) for up to 6 passengers and 6 suitcases, plus 10% off your first ride with code ROYAL10. Farther areas beyond 18 km are confirmed transparently before you book.",
        },
        {
          question: "What happens if my flight into Pearson is delayed late at night?",
          answer:
            "We track your flight number in real time 24/7. If your flight is delayed by 1 hour or 4 hours, your chauffeur's staging time automatically shifts to match your actual landing.",
        },
        {
          question: "Can I request a child car seat for my family arrival?",
          answer:
            "Yes. Rear-facing, forward-facing, and booster seats can be arranged when you include the request in your booking notes or WhatsApp us at (437) 214-9283.",
        },
      ]}
      relatedLinks={[
        {
          href: "/mississauga-to-pearson-airport-limo/",
          label: "Mississauga to Pearson Airport Limo",
          subtext: "Book your return departure from Mississauga to YYZ",
        },
        {
          href: "/pearson-to-downtown-toronto-limo/",
          label: "Pearson to Downtown Toronto Limo",
          subtext: "Direct executive SUV transfers into Downtown Toronto",
        },
        {
          href: "/brampton-airport-limo/",
          label: "Brampton Airport Limo",
          subtext: "24/7 flat-rate Pearson transfers to & from Brampton",
        },
        {
          href: "/oakville-airport-limo/",
          label: "Oakville Airport Limo",
          subtext: "Direct luxury SUV service between YYZ and Oakville",
        },
        {
          href: "/pearson-airport-limo-for-us-visitors/",
          label: "Pearson Airport Limo for US Visitors",
          subtext: "Pre-arranged YYZ pickups for US business & leisure travelers",
        },
        {
          href: "/airport-limo-toronto/",
          label: "Toronto Airport Limo (YYZ & YTZ)",
          subtext: "Full Pearson & Billy Bishop chauffeur service",
        },
      ]}
    />
  );
}
