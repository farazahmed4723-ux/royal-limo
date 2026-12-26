import type { Metadata, Viewport } from "next";
import { Montserrat, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CursorFollower from "@/components/CursorFollower";
import AskRoyal12Chat from "@/components/AskRoyal12Chat";
import { AuthProvider } from "@/context/AuthContext";
import AuthModal from "@/components/AuthModal";
import MobileStickyBar from "@/components/MobileStickyBar";
import { Analytics } from "@vercel/analytics/next";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#08090B",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

const SITE_URL = "https://royaltwelvelimo.com";
const HERO_IMAGE_URL = `${SITE_URL}/images/royal12/hero-suburban-jet.jpg`;
const LOGO_IMAGE_URL = `${SITE_URL}/images/royal12/royal12-logo.png`;

export const metadata: Metadata = {
  title: "Royal Twelve Limo | Limo Service Mississauga & Toronto",
  description:
    "Royal Twelve Limo is a premium black SUV chauffeur service founded by Syed Kamran Ali, serving Mississauga, Toronto and the GTA 24/7 for airport transfers, corporate travel, weddings and private clients.",
  keywords: [
    "Royal Twelve Limo",
    "Syed Kamran Ali",
    "Toronto limo service",
    "Mississauga limo service",
    "GTA limousine service",
    "Toronto airport limo",
    "Pearson airport limousine",
    "Black SUV chauffeur service Toronto",
    "Corporate limousine service Toronto",
    "Wedding limo Mississauga",
    "Private chauffeur Toronto",
    "Executive transportation GTA",
  ],
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    title: "Royal Twelve Limo | Limo Service Mississauga & Toronto",
    description:
      "Premium black SUV chauffeur service in Mississauga, Toronto and the GTA, founded by Syed Kamran Ali. Available 24/7 for airport transfers, corporate travel, weddings and private clients.",
    url: SITE_URL,
    siteName: "Royal Twelve Limo",
    locale: "en_CA",
    type: "website",
    images: [
      {
        url: HERO_IMAGE_URL,
        width: 1920,
        height: 1080,
        alt: "Royal Twelve Limo black SUV chauffeur service in Mississauga and Toronto",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Royal Twelve Limo | Limo Service Mississauga & Toronto",
    description:
      "Premium black SUV chauffeur service in Mississauga, Toronto and the GTA, founded by Syed Kamran Ali. Available 24/7 for airport transfers, corporate travel, weddings and private clients.",
    images: [HERO_IMAGE_URL],
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "y7FX4TJsKpkyW5JIDJz8I4AxvYBJK-aH2F1SBzUXYec",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#localbusiness`,
    name: "Royal Twelve Limo",
    description:
      "Royal Twelve Limo is a premium 24/7 black SUV chauffeur service founded by Syed Kamran Ali, serving Mississauga, Toronto and the Greater Toronto Area for airport transfers, corporate travel, weddings, special events, hourly chauffeur service and private client transportation.",
    url: SITE_URL,
    founder: {
      "@type": "Person",
      name: "Syed Kamran Ali",
    },
    telephone: "+1-437-214-9283",
    email: "royaltwelve.ca@gmail.com",
    logo: LOGO_IMAGE_URL,
    image: HERO_IMAGE_URL,
    sameAs: ["https://share.google/j0cXTFZLTm44vZAEy"],
    areaServed: [
      { "@type": "City", name: "Mississauga" },
      { "@type": "City", name: "Toronto" },
      { "@type": "AdministrativeArea", name: "Greater Toronto Area" },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "00:00",
        closes: "23:59",
      },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Royal Twelve Limo Chauffeur Services",
      itemListElement: [
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Airport Transfers" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Corporate Travel" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Wedding Limo Service" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Special Events" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Hourly Chauffeur Service" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Private Client Transportation" } },
      ],
    },
    currenciesAccepted: "CAD",
    paymentAccepted: "Interac e-Transfer, In-Person Payment, Cash",
  };

  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-XXXXXXXXXX";

  return (
    <html
      lang="en-CA"
      suppressHydrationWarning
      className={`${montserrat.variable} ${jakarta.variable} scroll-smooth antialiased`}
    >
      <head>
        {/* Google Analytics 4: [OWNER NEW GA4 ID] */}
        {gaMeasurementId && (
          <>
            <Script
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            />
            <Script
              id="google-analytics"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaMeasurementId}', {
                    page_path: window.location.pathname,
                  });
                `,
              }}
            />
          </>
        )}
        <script
          id="theme-initializer"
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var urlTheme = null;
                try {
                  var p = new URLSearchParams(window.location.search);
                  urlTheme = p.get('theme');
                } catch(err) {}
                var saved = (urlTheme === 'day' || urlTheme === 'night') ? urlTheme : localStorage.getItem('luxury-theme-mode');
                if (!saved) {
                  saved = localStorage.getItem('royal12-theme');
                }
                var theme = saved;
                if (theme !== 'day' && theme !== 'night') {
                  var hour = new Date().getHours();
                  theme = (hour >= 6 && hour < 18) ? 'day' : 'night';
                }
                if (urlTheme === 'day' || urlTheme === 'night') {
                  localStorage.setItem('luxury-theme-mode', theme);
                  localStorage.setItem('royal12-theme', theme);
                }
                document.documentElement.setAttribute('data-theme', theme);
                document.documentElement.classList.remove('day', 'night', 'light-mode');
                document.documentElement.classList.add(theme);
                if (theme === 'day') {
                  document.documentElement.classList.add('light-mode');
                }
              } catch(e) {}
            })()`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col selection:bg-[var(--accent-gold)] selection:text-black">
        <AuthProvider>
          <CursorFollower />
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
          <div className="h-24 md:hidden" aria-hidden="true" />
          <MobileStickyBar />
          <AskRoyal12Chat />
          <AuthModal />
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
