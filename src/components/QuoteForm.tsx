"use client";

import { useState } from "react";
import { Phone, Calendar, Clock, Users, Car, CheckCircle2, AlertCircle, ArrowRight, Star, MessageCircle } from "lucide-react";
import AddressAutocompleteInput from "./AddressAutocompleteInput";

interface QuoteFormProps {
  isAirport?: boolean;
  defaultService?: string;
  title?: string;
  subtitle?: string;
}

export default function QuoteForm({
  isAirport = false,
  defaultService = "Chauffeur Service",
  title = "Get My Flat Rate",
  subtitle = "No holiday surge. Flat rate locked in before your trip.",
}: QuoteFormProps) {
  const [formData, setFormData] = useState({
    pickup: "",
    dropoff: "",
    date: "",
    time: "",
    passengers: "2",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [quoteId, setQuoteId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    pickup?: string;
    dropoff?: string;
    date?: string;
    time?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { pickup?: string; dropoff?: string; date?: string; time?: string } = {};
    if (!formData.pickup.trim()) errs.pickup = "Please enter your pickup address or airport.";
    if (!formData.dropoff.trim()) errs.dropoff = "Please enter your drop-off destination.";
    if (!formData.date) errs.date = "Please choose your trip date.";
    if (!formData.time) errs.time = "Please choose your pickup time.";

    if (errs.pickup || errs.dropoff || errs.date || errs.time) {
      setFieldErrors(errs);
      setErrorMsg("Please fill in the highlighted fields below.");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        name: "Flat-Rate Quote Visitor",
        phone: "WhatsApp / Call Follow-Up",
        email: "quote-visitor@royaltwelvelimo.com",
        pickup: formData.pickup.trim(),
        dropoff: formData.dropoff.trim(),
        date: formData.date,
        time: formData.time,
        passengers: formData.passengers,
        luggage: formData.passengers,
        vehicle: "Black SUV",
        serviceName: defaultService,
      };

      const res = await fetch("/api/quote/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit quote request.");
      }

      const qId = data.quoteId || "Q-CONFIRMED";
      await fetch("https://formspree.io/f/myewalgy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          quoteRef: qId,
          service: defaultService,
          name: "Flat-Rate Quote Request",
          email: "royaltwelve.ca@gmail.com",
          _replyto: "royaltwelve.ca@gmail.com",
          pickup: formData.pickup.trim(),
          dropoff: formData.dropoff.trim(),
          date: formData.date,
          time: formData.time,
          passengers: String(formData.passengers),
          vehicle: "Black SUV",
          _subject: `New Flat Rate Request ${qId} (${formData.passengers} pax)`,
        }),
      }).catch((err) => console.warn("Formspree direct notice:", err));

      setQuoteId(qId);
      setSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Submission failed. For urgent pickup call (437) 214-9283."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappSummary = encodeURIComponent(
    `Hello Royal Twelve Limo, please confirm my flat rate (ROYAL10):\nPickup: ${formData.pickup}\nDrop-off: ${formData.dropoff}\nDate: ${formData.date} at ${formData.time}\nPassengers: ${formData.passengers} (Black SUV)`
  );

  if (submitted) {
    return (
      <div className="p-6 sm:p-10 pb-8 rounded-3xl bg-[var(--bg-card)] border-2 border-[var(--accent-gold)] shadow-2xl text-center space-y-5 animate-in fade-in duration-500">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-gold)]">
            Quote Reference: {quoteId}
          </span>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Flat-Rate Request Received
          </h3>
          <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] max-w-lg mx-auto">
            We reply fast on WhatsApp. For urgent pickup call{" "}
            <a href="tel:+14372149283" className="text-[var(--accent-gold)] underline">
              (437) 214-9283
            </a>
            .
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto space-y-1.5 text-left">
          <div className="flex justify-between gap-2">
            <span className="font-medium text-[var(--text-primary)]">Route:</span>
            <span className="truncate max-w-[220px]">
              {formData.pickup} → {formData.dropoff}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-medium text-[var(--text-primary)]">Schedule:</span>
            <span>
              {formData.date} at {formData.time}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-medium text-[var(--text-primary)]">Passengers:</span>
            <span>{formData.passengers} (Black SUV • Code ROYAL10)</span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={`https://wa.me/14372149283?text=${whatsappSummary}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Open WhatsApp for Instant Reply</span>
          </a>
          <a
            href="tel:+14372149283"
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--bg-secondary)] border border-[var(--accent-gold)] text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-black transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span>Call (437) 214-9283</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({
                pickup: "",
                dropoff: "",
                date: "",
                time: "",
                passengers: "2",
              });
            }}
            className="w-full sm:w-auto px-4 py-2.5 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Check Another Route
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-8 lg:p-10 pb-8 shadow-2xl relative overflow-hidden">
      {/* Header */}
      <div className="mb-6 text-left space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          <Car className="w-3.5 h-3.5" />
          <span>{defaultService} • 10% Off First Ride (ROYAL10)</span>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          {subtitle} For urgent or same-day airport pickups, call or WhatsApp{" "}
          <a href="tel:+14372149283" className="text-[var(--accent-gold)] font-bold hover:underline">
            (437) 214-9283
          </a>{" "}
          for an immediate flat rate.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
          {isAirport && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 font-semibold">
              <Clock className="w-3.5 h-3.5" />
              <span>45 minutes free wait</span>
            </span>
          )}
          <a
            href="https://g.page/r/CQYyYgEgZId3EBM/review"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/35 hover:border-[var(--accent-gold)] text-[var(--text-primary)] font-semibold transition-colors"
          >
            <Star className="w-3.5 h-3.5 text-[#F5A623] fill-[#F5A623]" />
            <span>5.0 rating on Google • 6&nbsp;passengers, 6&nbsp;bags, one price • Black SUV</span>
          </a>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-left" noValidate>
        {/* Row 1: Pickup & Drop-off */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] mb-1.5">
              Pickup Location <span className="text-red-400">*</span>
            </label>
            <AddressAutocompleteInput
              required
              placeholder="e.g. Mississauga address or Toronto Pearson (YYZ)"
              value={formData.pickup}
              onChangeText={(val) => {
                setFormData((prev) => ({ ...prev, pickup: val }));
                if (fieldErrors.pickup) setFieldErrors((p) => ({ ...p, pickup: undefined }));
              }}
              onSelectPlace={(place) => {
                setFormData((prev) => ({ ...prev, pickup: place.address }));
                if (fieldErrors.pickup) setFieldErrors((p) => ({ ...p, pickup: undefined }));
              }}
              inputClassName="w-full min-h-[46px] pl-10 pr-9 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:outline-none"
              ariaLabel="Pickup Location"
            />
            {fieldErrors.pickup && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.pickup}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] mb-1.5">
              Drop-off Location <span className="text-red-400">*</span>
            </label>
            <AddressAutocompleteInput
              required
              placeholder="e.g. Pearson Terminal 1 / 3 or Downtown Toronto"
              value={formData.dropoff}
              onChangeText={(val) => {
                setFormData((prev) => ({ ...prev, dropoff: val }));
                if (fieldErrors.dropoff) setFieldErrors((p) => ({ ...p, dropoff: undefined }));
              }}
              onSelectPlace={(place) => {
                setFormData((prev) => ({ ...prev, dropoff: place.address }));
                if (fieldErrors.dropoff) setFieldErrors((p) => ({ ...p, dropoff: undefined }));
              }}
              inputClassName="w-full min-h-[46px] pl-10 pr-9 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:outline-none"
              ariaLabel="Drop-off Location"
            />
            {fieldErrors.dropoff && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.dropoff}</p>}
          </div>
        </div>

        {/* Row 2: Date, Time & Passengers Only */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="quote-date" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Date <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--accent-gold)] pointer-events-none" />
              <input
                id="quote-date"
                type="date"
                required
                value={formData.date}
                onChange={(e) => {
                  setFormData({ ...formData, date: e.target.value });
                  if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: undefined }));
                }}
                className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] focus:outline-none"
              />
            </div>
            {fieldErrors.date && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.date}</p>}
          </div>

          <div>
            <label htmlFor="quote-time" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Time <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--accent-gold)] pointer-events-none" />
              <input
                id="quote-time"
                type="time"
                required
                value={formData.time}
                onChange={(e) => {
                  setFormData({ ...formData, time: e.target.value });
                  if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: undefined }));
                }}
                className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] focus:outline-none"
              />
            </div>
            {fieldErrors.time && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.time}</p>}
          </div>

          <div>
            <label htmlFor="quote-passengers" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Passengers (Up to 6)
            </label>
            <div className="relative">
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--accent-gold)] pointer-events-none" />
              <select
                id="quote-passengers"
                value={formData.passengers}
                onChange={(e) => setFormData({ ...formData, passengers: e.target.value })}
                className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? "Passenger" : "Passengers"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Free child seat & no holiday surge note */}
        <p className="text-xs text-[var(--text-secondary)]">
          <strong className="text-[var(--accent-gold)]">Free child seat on request</strong> — mention it when booking. No holiday surge. Flat rate locked in before your trip.
        </p>

        {/* Submit Actions (Generous bottom clearance above mobile sticky bar) */}
        <div className="pt-2 pb-4 sm:pb-0 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-widest gold-button shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>{isSubmitting ? "Sending..." : "Get My Flat Rate"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span>Urgent pickup?</span>
            <a
              href="tel:+14372149283"
              className="text-[var(--accent-gold)] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>(437) 214-9283</span>
            </a>
          </div>
        </div>
      </form>
    </div>
  );
}
