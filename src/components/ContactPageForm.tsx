"use client";

import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import {
  buildTelHref,
  buildWhatsAppHref,
  validateCustomerEmail,
  validateCustomerName,
  validateMobileNumber,
} from "@/lib/formValidation";

const FORMSPREE_ENDPOINT = "https://formspree.io/f/myewalgy";

export default function ContactPageForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    email?: string;
    message?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errs: { name?: string; phone?: string; email?: string; message?: string } = {};
    const nameErr = validateCustomerName(formData.name);
    const phoneErr = validateMobileNumber(formData.phone);
    const emailErr = validateCustomerEmail(formData.email);
    if (nameErr) errs.name = nameErr;
    if (phoneErr) errs.phone = phoneErr;
    if (emailErr) errs.email = emailErr;
    if (!formData.message.trim()) errs.message = "Please enter your message.";

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg(null);

    const cleanName = formData.name.trim();
    const cleanPhone = formData.phone.trim();
    const cleanEmail = formData.email.trim();
    const cleanMessage = formData.message.trim();
    const callLink = buildTelHref(cleanPhone) || cleanPhone;
    const waLink =
      buildWhatsAppHref(cleanPhone, `Hello ${cleanName}, this is Royal Twelve Limo following up on your inquiry.`) || "";

    const payload = {
      Customer_Name: cleanName,
      Mobile_WhatsApp: cleanPhone,
      Call_Customer: callLink,
      WhatsApp_Customer: waLink,
      Customer_Email: cleanEmail,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      _replyto: cleanEmail,
      message: cleanMessage,
      serviceType: "Contact Page Direct Inquiry",
      _subject: `New Inquiry from ${cleanName} (${cleanPhone})`,
    };

    let delivered = false;

    try {
      const fsRes = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (fsRes.ok) {
        delivered = true;
      }
    } catch (fsErr) {
      console.warn("Formspree client post notice:", fsErr);
    }

    try {
      const apiRes = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (apiRes.ok) {
        delivered = true;
      }
    } catch (apiErr) {
      console.warn("Local API contact post notice:", apiErr);
    }

    setIsSubmitting(false);

    if (delivered) {
      setSubmitted(true);
    } else {
      setErrorMsg("Message delivery had a temporary network delay. Please call (437) 214-9283.");
    }
  };

  if (submitted) {
    return (
      <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4 animate-in fade-in duration-300">
        <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Thank you! We will contact you shortly to confirm your flat rate.
        </h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
          We received your details (<strong className="text-[var(--text-primary)]">{formData.phone}</strong> &bull;{" "}
          <span className="text-[var(--accent-gold)] font-bold">{formData.email}</span>).
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({ name: "", phone: "", email: "", message: "" });
            }}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-md cursor-pointer"
          >
            Send Another Inquiry
          </button>
          <a
            href="tel:+14372149283"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-gold)] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-center transition-colors"
          >
            Urgent? Call (437) 214-9283
          </a>
        </div>
      </div>
    );
  }

  return (
    <form
      action={FORMSPREE_ENDPOINT}
      method="POST"
      onSubmit={handleSubmit}
      className="space-y-4"
      noValidate
    >
      {errorMsg && (
        <p role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
          {errorMsg}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Your Name *
          </label>
          <input
            id="contact-name"
            type="text"
            name="name"
            autoComplete="name"
            required
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
            }}
            placeholder="Your full name"
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
          />
          {fieldErrors.name && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.name}</p>}
        </div>

        <div>
          <label htmlFor="contact-phone" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Mobile / WhatsApp Number *
          </label>
          <input
            id="contact-phone"
            type="tel"
            name="phone"
            inputMode="tel"
            autoComplete="tel"
            required
            value={formData.phone}
            onChange={(e) => {
              setFormData({ ...formData, phone: e.target.value });
              if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
            }}
            placeholder="+1 (437) 555-0192"
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
          />
          {fieldErrors.phone && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.phone}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
          Email *
        </label>
        <input
          id="contact-email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          value={formData.email}
          onChange={(e) => {
            setFormData({ ...formData, email: e.target.value });
            if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
          }}
          placeholder="name@email.com"
          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
        />
        {fieldErrors.email && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.email}</p>}
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
          Notes / Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          value={formData.message}
          onChange={(e) => {
            setFormData({ ...formData, message: e.target.value });
            if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: undefined }));
          }}
          placeholder="Describe your pickup, drop-off, date, time, or special requests..."
          className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
        />
        {fieldErrors.message && <p role="alert" className="text-xs text-rose-400 mt-1">{fieldErrors.message}</p>}
      </div>

      <div className="pt-2 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all disabled:opacity-60"
          >
            <span>{isSubmitting ? "Sending..." : "Get My Flat Rate"}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
          <Link
            href="/get-a-quote/"
            className="text-xs text-[var(--accent-gold)] hover:underline font-semibold"
          >
            Need a quick trip quote? Use the 10-field form →
          </Link>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          We will call or WhatsApp you with your flat rate. No spam.
        </p>
      </div>
    </form>
  );
}
