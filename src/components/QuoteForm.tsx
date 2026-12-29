"use client";

import { useState, useId } from "react";
import {
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  Users,
  Briefcase,
  FileText,
  Car,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Star,
  MessageCircle,
} from "lucide-react";
import AddressAutocompleteInput from "./AddressAutocompleteInput";
import {
  SimpleQuoteFormErrors,
  SimpleQuoteFormValues,
  buildTelHref,
  buildWhatsAppHref,
  validateSimpleQuoteForm,
} from "@/lib/formValidation";

interface QuoteFormProps {
  isAirport?: boolean;
  defaultService?: string;
  title?: string;
  subtitle?: string;
  variant?: "default" | "hero";
}

export default function QuoteForm({
  isAirport = false,
  defaultService = "Chauffeur Service",
  title = "Get My Flat Rate",
  subtitle = "No holiday surge. Flat rate locked in before your trip.",
  variant = "default",
}: QuoteFormProps) {
  const uid = useId();
  const isHero = variant === "hero";

  const [formData, setFormData] = useState<SimpleQuoteFormValues>({
    name: "",
    phone: "",
    email: "",
    pickup: "",
    dropoff: "",
    date: "",
    time: "",
    passengers: "2",
    luggage: "",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [quoteId, setQuoteId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SimpleQuoteFormErrors>({});

  const clearError = (field: keyof SimpleQuoteFormValues) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errs = validateSimpleQuoteForm(formData);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg("");

    const cleanName = formData.name.trim();
    const cleanPhone = formData.phone.trim();
    const cleanEmail = formData.email.trim();
    const cleanPickup = formData.pickup.trim();
    const cleanDropoff = formData.dropoff.trim();
    const cleanLuggage = formData.luggage.trim();
    const cleanNotes = formData.notes.trim();

    try {
      const payload = {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        pickup: cleanPickup,
        dropoff: cleanDropoff,
        date: formData.date,
        time: formData.time,
        passengers: formData.passengers,
        luggage: cleanLuggage || "Not specified",
        notes: cleanNotes || "",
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
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          setFieldErrors(data.fieldErrors);
        }
        throw new Error(data.error || "Please check your details and try again.");
      }

      const qId = data.quoteId || "Q-CONFIRMED";
      const customerCallLink = buildTelHref(cleanPhone) || cleanPhone;
      const customerWaLink =
        buildWhatsAppHref(
          cleanPhone,
          `Hello ${cleanName}, this is Royal Twelve Limo regarding your flat-rate quote (${qId}) for ${cleanPickup} to ${cleanDropoff}.`
        ) || "";

      // Owner-first Formspree delivery so customer contact details are at the very top
      await fetch("https://formspree.io/f/myewalgy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          Customer_Name: cleanName,
          Mobile_WhatsApp: cleanPhone,
          Call_Customer: customerCallLink,
          WhatsApp_Customer: customerWaLink,
          Customer_Email: cleanEmail,
          Quote_Ref: qId,
          Pickup_Location: cleanPickup,
          Dropoff_Location: cleanDropoff,
          Date: formData.date,
          Time: formData.time,
          Passengers: String(formData.passengers),
          Luggage: cleanLuggage || "Optional (not specified)",
          Notes: cleanNotes || "None",
          Service: defaultService,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          _replyto: cleanEmail,
          _subject: `New Flat Rate Quote ${qId} — ${cleanName} (${cleanPhone})`,
        }),
      }).catch((err) => console.warn("Formspree direct notice:", err));

      setQuoteId(qId);
      setSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please call or WhatsApp (437) 214-9283."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelClass = isHero
    ? "block text-[11px] font-bold uppercase tracking-wider text-[#F5A623] mb-1"
    : "block text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1.5";

  const optionalLabelClass = isHero
    ? "block text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1] mb-1"
    : "block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5";

  const inputBaseClass = isHero
    ? "w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0A1628] border border-[#F5A623]/35 focus:border-[#F5A623] focus:ring-2 focus:ring-[#F5A623]/40 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/70 focus:outline-none transition-all"
    : "w-full min-h-[48px] pl-10 pr-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none transition-all";

  const textareaBaseClass = isHero
    ? "w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0A1628] border border-[#F5A623]/35 focus:border-[#F5A623] focus:ring-2 focus:ring-[#F5A623]/40 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/70 focus:outline-none resize-none transition-all"
    : "w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:ring-2 focus:ring-[var(--accent-gold)]/40 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/60 focus:outline-none resize-none transition-all";

  const whatsappSummary = encodeURIComponent(
    `Hello Royal Twelve Limo, I just requested a flat rate (${quoteId}):\nName: ${formData.name}\nMobile: ${formData.phone}\nPickup: ${formData.pickup}\nDrop-off: ${formData.dropoff}\nDate: ${formData.date} at ${formData.time}\nPassengers: ${formData.passengers}`
  );

  if (submitted) {
    return (
      <div
        className={
          isHero
            ? "rounded-2xl sm:rounded-3xl bg-[#06101E]/95 border-2 border-[#F5A623] backdrop-blur-xl p-5 sm:p-6 shadow-2xl text-center space-y-4"
            : "p-6 sm:p-10 pb-8 rounded-3xl bg-[var(--bg-card)] border-2 border-[var(--accent-gold)] shadow-2xl text-center space-y-5 animate-in fade-in duration-500"
        }
      >
        <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F5A623]">
            Quote Reference: {quoteId}
          </span>
          <h3
            className={`font-display text-xl sm:text-2xl font-bold ${
              isHero ? "text-white" : "text-[var(--text-primary)]"
            }`}
          >
            Thank you! We will contact you shortly to confirm your flat rate.
          </h3>
          <p className={`text-xs sm:text-sm ${isHero ? "text-[#CBD5E1]" : "text-[var(--text-secondary)]"}`}>
            We will reach out to <strong className={isHero ? "text-white" : "text-[var(--text-primary)]"}>{formData.phone}</strong> or{" "}
            <strong className={isHero ? "text-white" : "text-[var(--text-primary)]"}>{formData.email}</strong>.
          </p>
        </div>

        <div
          className={`p-3.5 rounded-2xl text-xs space-y-1 text-left max-w-md mx-auto ${
            isHero
              ? "bg-[#0A1628] border border-[#F5A623]/25 text-[#CBD5E1]"
              : "bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
          }`}
        >
          <div className="flex justify-between gap-2">
            <span className="font-semibold">Name:</span>
            <span className={isHero ? "text-white" : "text-[var(--text-primary)]"}>{formData.name}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold">Mobile:</span>
            <span className={isHero ? "text-white" : "text-[var(--text-primary)]"}>{formData.phone}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold">Route:</span>
            <span className={`truncate max-w-[220px] ${isHero ? "text-white" : "text-[var(--text-primary)]"}`}>
              {formData.pickup} → {formData.dropoff}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold">Schedule:</span>
            <span className={isHero ? "text-white" : "text-[var(--text-primary)]"}>
              {formData.date} at {formData.time} ({formData.passengers} Pax)
            </span>
          </div>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <a
            href={`https://wa.me/14372149283?text=${whatsappSummary}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Now</span>
          </a>
          <a
            href="tel:+14372149283"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider border border-[#F5A623] text-[#F5A623] hover:bg-[#F5A623] hover:text-black transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span>Call (437) 214-9283</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({
                name: "",
                phone: "",
                email: "",
                pickup: "",
                dropoff: "",
                date: "",
                time: "",
                passengers: "2",
                luggage: "",
                notes: "",
              });
            }}
            className="px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-white cursor-pointer"
          >
            New Quote
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        isHero
          ? "booking-console-container rounded-2xl sm:rounded-3xl bg-[#06101E]/95 border border-[#F5A623]/40 backdrop-blur-xl p-4 sm:p-5 shadow-2xl shadow-black/95 ring-1 ring-white/10 text-left"
          : "rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-8 lg:p-10 pb-8 shadow-2xl relative overflow-hidden text-left"
      }
    >
      {/* Header */}
      {isHero ? (
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#F5A623]/20">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              {title}
            </h2>
            <p className="text-[11px] text-[#94A3B8]">
              10% off first ride with code <strong className="text-[#F5A623]">ROYAL10</strong> • No holiday surge
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>24/7 Live</span>
          </span>
        </div>
      ) : (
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
      )}

      {errorMsg && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className={isHero ? "space-y-2.5 text-left" : "space-y-4 text-left"} noValidate>
        {/* 1. Your Name (required) */}
        <div>
          <label htmlFor={`${uid}-name`} className={labelClass}>
            Your Name <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
            <input
              id={`${uid}-name`}
              name="name"
              type="text"
              autoComplete="name"
              required
              placeholder="Your full name"
              value={formData.name}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, name: e.target.value }));
                clearError("name");
              }}
              className={inputBaseClass}
            />
          </div>
          {fieldErrors.name && (
            <p role="alert" className="text-xs text-rose-400 mt-1">
              {fieldErrors.name}
            </p>
          )}
        </div>

        {/* 2. Mobile / WhatsApp Number (required) & 3. Email (required) */}
        <div className={`grid grid-cols-1 ${isHero ? "sm:grid-cols-2 gap-2.5" : "md:grid-cols-2 gap-4"}`}>
          <div>
            <label htmlFor={`${uid}-phone`} className={labelClass}>
              Mobile / WhatsApp Number <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <input
                id={`${uid}-phone`}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="+1 (437) 555-0192"
                value={formData.phone}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, phone: e.target.value }));
                  clearError("phone");
                }}
                className={inputBaseClass}
              />
            </div>
            {fieldErrors.phone && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${uid}-email`} className={labelClass}>
              Email <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="name@email.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, email: e.target.value }));
                  clearError("email");
                }}
                className={inputBaseClass}
              />
            </div>
            {fieldErrors.email && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.email}
              </p>
            )}
          </div>
        </div>

        {/* 4. Pickup Location (required) & 5. Drop-off Location (required) */}
        <div className={`grid grid-cols-1 ${isHero ? "gap-2.5" : "md:grid-cols-2 gap-4"}`}>
          <div>
            <label htmlFor={`${uid}-pickup`} className={labelClass}>
              Pickup Location <span className="text-red-400">*</span>
            </label>
            <AddressAutocompleteInput
              required
              placeholder="Airport, Hotel, or Street Address"
              value={formData.pickup}
              onChangeText={(val) => {
                setFormData((prev) => ({ ...prev, pickup: val }));
                clearError("pickup");
              }}
              onSelectPlace={(place) => {
                setFormData((prev) => ({ ...prev, pickup: place.address }));
                clearError("pickup");
              }}
              inputClassName={inputBaseClass}
              ariaLabel="Pickup Location"
            />
            {fieldErrors.pickup && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.pickup}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${uid}-dropoff`} className={labelClass}>
              Drop-off Location <span className="text-red-400">*</span>
            </label>
            <AddressAutocompleteInput
              required
              placeholder="Pearson Airport (YYZ), Hotel, or Address"
              value={formData.dropoff}
              onChangeText={(val) => {
                setFormData((prev) => ({ ...prev, dropoff: val }));
                clearError("dropoff");
              }}
              onSelectPlace={(place) => {
                setFormData((prev) => ({ ...prev, dropoff: place.address }));
                clearError("dropoff");
              }}
              inputClassName={inputBaseClass}
              ariaLabel="Drop-off Location"
            />
            {fieldErrors.dropoff && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.dropoff}
              </p>
            )}
          </div>
        </div>

        {/* 6. Date (required), 7. Time (required), 8. Passengers (required), 9. Luggage (optional) */}
        <div className={`grid grid-cols-2 ${isHero ? "sm:grid-cols-2 gap-2.5" : "sm:grid-cols-4 gap-4"}`}>
          <div>
            <label htmlFor={`${uid}-date`} className={labelClass}>
              Date <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <input
                id={`${uid}-date`}
                name="date"
                type="date"
                required
                value={formData.date}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, date: e.target.value }));
                  clearError("date");
                }}
                className={inputBaseClass}
              />
            </div>
            {fieldErrors.date && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.date}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${uid}-time`} className={labelClass}>
              Time <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <input
                id={`${uid}-time`}
                name="time"
                type="time"
                required
                value={formData.time}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, time: e.target.value }));
                  clearError("time");
                }}
                className={inputBaseClass}
              />
            </div>
            {fieldErrors.time && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.time}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${uid}-passengers`} className={labelClass}>
              Passengers <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <select
                id={`${uid}-passengers`}
                name="passengers"
                required
                value={formData.passengers}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, passengers: e.target.value }));
                  clearError("passengers");
                }}
                className={inputBaseClass}
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? "Passenger" : "Passengers"}
                  </option>
                ))}
              </select>
            </div>
            {fieldErrors.passengers && (
              <p role="alert" className="text-xs text-rose-400 mt-1">
                {fieldErrors.passengers}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${uid}-luggage`} className={optionalLabelClass}>
              Luggage (Optional)
            </label>
            <div className="relative">
              <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F5A623] pointer-events-none" />
              <select
                id={`${uid}-luggage`}
                name="luggage"
                value={formData.luggage}
                onChange={(e) => setFormData((prev) => ({ ...prev, luggage: e.target.value }))}
                className={inputBaseClass}
              >
                <option value="">Optional (0–6 bags)</option>
                {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? "Suitcase" : "Suitcases"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 10. Notes (optional) */}
        <div>
          <label htmlFor={`${uid}-notes`} className={optionalLabelClass}>
            Notes (Optional)
          </label>
          <div className="relative">
            <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-[#F5A623] pointer-events-none" />
            <textarea
              id={`${uid}-notes`}
              name="notes"
              rows={isHero ? 2 : 3}
              placeholder="Flight number, free child seat on request, or pickup instructions..."
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              className={textareaBaseClass}
            />
          </div>
        </div>

        {/* Submit Button & Required Helper Text */}
        <div className={isHero ? "pt-1 space-y-2" : "pt-2 pb-4 sm:pb-0 space-y-2.5"}>
          <button
            type="submit"
            disabled={isSubmitting}
            className={
              isHero
                ? "w-full min-h-[48px] py-3 px-5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider gold-button inline-flex items-center justify-center gap-2 shadow-xl shadow-[#F5A623]/30 hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                : "w-full sm:w-auto min-h-[50px] px-8 py-3.5 rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-widest gold-button shadow-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            }
          >
            <span>{isSubmitting ? "Sending..." : "Get My Flat Rate"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className={`text-xs ${isHero ? "text-[#CBD5E1] text-center" : "text-[var(--text-secondary)]"}`}>
            We will call or WhatsApp you with your flat rate. No spam.
          </p>
        </div>
      </form>
    </div>
  );
}
