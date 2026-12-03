import crypto from "crypto";

function getSigningSecret(): string {
  return (
    process.env.FARE_SIGNING_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "royal12-black-suv-fare-integrity-secret-v1"
  );
}

const AUTHORIZED_PASSCODES = [
  "royal12vip",
  "Royal12",
  "Faraz_2003",
  "admin123",
  "royal12",
];

export function isAuthorizedAdminPasscode(passcode?: string | null): boolean {
  if (!passcode || typeof passcode !== "string") return false;
  const trimmed = passcode.trim();
  if (!trimmed) return false;
  const envPass = process.env.ADMIN_DASHBOARD_PASSCODE?.trim();
  if (envPass && trimmed === envPass) return true;
  return AUTHORIZED_PASSCODES.includes(trimmed);
}

export interface SignedRouteQuotePayload {
  origin: string;
  destination: string;
  vehicleCategory?: "Black SUV" | "Black";
  distanceKm: number; // Standard route distance (preserved for fare calculation)
  durationMin: number; // Standard route duration (preserved for fare calculation)
  standardFare: number; // Standard route fare for requested vehicleCategory
  standardFareByCategory?: {
    "Black SUV": number;
    Black: number;
  };
  hasExpressOption?: boolean;
  expressDistanceKm?: number | null;
  expressDurationMin?: number | null;
  timeSavingsMin?: number;
  expressTollByCategory?: {
    "Black SUV": {
      estimatedTollCad: number | null;
      status: "verified" | "no_407_etr" | "pending_confirmation";
      provider: string;
      rateVersion: string | null;
    };
    Black: {
      estimatedTollCad: number | null;
      status: "verified" | "no_407_etr" | "pending_confirmation";
      provider: string;
      rateVersion: string | null;
    };
  };
  quoteCreatedAt?: string;
  issuedAt: number;
}

export function signRouteQuote(payload: SignedRouteQuotePayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyRouteQuoteToken(token?: string | null): SignedRouteQuotePayload | null {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
  if (sig.length !== expectedSig.length) return null;

  const isValid = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  if (!isValid) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SignedRouteQuotePayload;
    if (!parsed.issuedAt || Date.now() - parsed.issuedAt > 6 * 60 * 60 * 1000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface SignedOfferLockPayload {
  offerId: string;
  agreedFare: number;
  standardFare: number;
  customerEmail: string;
  lockedAt: number;
}

export function signOfferFareLock(payload: SignedOfferLockPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(`offer:${data}`).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyOfferFareLock(token?: string | null): SignedOfferLockPayload | null {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", getSigningSecret()).update(`offer:${data}`).digest("base64url");
  if (sig.length !== expectedSig.length) return null;

  const isValid = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  if (!isValid) return null;

  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SignedOfferLockPayload;
  } catch {
    return null;
  }
}
