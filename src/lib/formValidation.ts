// Shared validation and contact-link utilities for all Royal Twelve Limo quote & booking forms.

export const PLACEHOLDER_VALUES = new Set([
  "flat-rate quote visitor",
  "flat-rate quote request",
  "whatsapp / call follow-up",
  "quote-visitor@royaltwelvelimo.com",
]);

export function validateCustomerName(raw?: string | null): string | null {
  const value = (raw || "").trim();
  if (!value || value.length < 2 || PLACEHOLDER_VALUES.has(value.toLowerCase())) {
    return "Please enter your name.";
  }
  return null;
}

export function validateMobileNumber(raw?: string | null): string | null {
  const value = (raw || "").trim();
  if (!value || PLACEHOLDER_VALUES.has(value.toLowerCase())) {
    return "Please enter your mobile number.";
  }
  // Allow international formats with +, spaces, dashes, parentheses, and dots — no letters
  if (!/^[+\d\s\-().]+$/.test(value)) {
    return "Please enter a valid mobile number (at least 10 digits).";
  }
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Please enter a valid mobile number (at least 10 digits).";
  }
  return null;
}

export function validateCustomerEmail(raw?: string | null): string | null {
  const value = (raw || "").trim();
  if (!value || PLACEHOLDER_VALUES.has(value.toLowerCase())) {
    return "Please enter your email address.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return "Please enter a valid email address (for example, name@email.com).";
  }
  return null;
}

export function buildTelHref(phone?: string | null): string | null {
  const value = (phone || "").trim();
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (value.startsWith("+")) return `tel:+${digits}`;
  if (digits.length === 10) return `tel:+1${digits}`;
  return `tel:+${digits}`;
}

export function buildWhatsAppHref(phone?: string | null, prefillText?: string): string | null {
  const value = (phone || "").trim();
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const waNumber = value.startsWith("+")
    ? digits
    : digits.length === 10
      ? `1${digits}`
      : digits;
  const base = `https://wa.me/${waNumber}`;
  return prefillText ? `${base}?text=${encodeURIComponent(prefillText)}` : base;
}

export interface SimpleQuoteFormValues {
  name: string;
  phone: string;
  email: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  passengers: string;
  luggage: string;
  notes: string;
}

export type SimpleQuoteFormErrors = Partial<Record<keyof SimpleQuoteFormValues, string>>;

export function validateSimpleQuoteForm(values: SimpleQuoteFormValues): SimpleQuoteFormErrors {
  const errors: SimpleQuoteFormErrors = {};

  const nameErr = validateCustomerName(values.name);
  if (nameErr) errors.name = nameErr;

  const phoneErr = validateMobileNumber(values.phone);
  if (phoneErr) errors.phone = phoneErr;

  const emailErr = validateCustomerEmail(values.email);
  if (emailErr) errors.email = emailErr;

  if (!values.pickup.trim()) {
    errors.pickup = "Please enter your pickup location.";
  }
  if (!values.dropoff.trim()) {
    errors.dropoff = "Please enter your drop-off location.";
  }
  if (!values.date.trim()) {
    errors.date = "Please choose your trip date.";
  }
  if (!values.time.trim()) {
    errors.time = "Please choose your pickup time.";
  }
  const pax = Number(values.passengers);
  if (!values.passengers || Number.isNaN(pax) || pax < 1 || pax > 6) {
    errors.passengers = "Please select number of passengers.";
  }

  return errors;
}
