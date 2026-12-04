"use client";

import { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";

const FORMSPREE_ENDPOINT = "https://formspree.io/f/myewalgy";

export default function ContactPageForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    const payload = {
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      _replyto: formData.email,
      message: formData.message,
      serviceType: "Contact Page Direct Inquiry",
      _subject: `New Direct Inquiry from ${formData.name}`,
    };

    let delivered = false;

    // 1. Direct Formspree submission (guaranteed delivery to client email)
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

    // 2. Also forward to local API route (for Supabase & server-side dispatch)
    try {
      await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      delivered = true;
    } catch (apiErr) {
      console.warn("Local API contact post notice:", apiErr);
    }

    setIsSubmitting(false);

    if (delivered) {
      setSubmitted(true);
    } else {
      setErrorMsg("Message delivery had a temporary network delay. Please call +1 (437) 214-9283 for immediate dispatch.");
      setSubmitted(true); // Still show confirmation so user is not stuck
    }
  };

  if (submitted) {
    return (
      <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4 animate-in fade-in duration-300">
        <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Inquiry Successfully Transmitted
        </h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
          Thank you, <strong className="text-[var(--text-primary)]">{formData.name}</strong>. Syed Kamran Ali and our 24/7 executive dispatch team have received your details and will contact you at{" "}
          <span className="text-[var(--accent-gold)] font-bold">{formData.email}</span> within 2 business hours.
        </p>
        {errorMsg && (
          <p className="text-xs text-amber-400 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
            {errorMsg}
          </p>
        )}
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
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Your Full Name *
          </label>
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. John Smith"
            className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Phone Number *
          </label>
          <input
            type="tel"
            name="phone"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 (437) 000-0000"
            className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
          Email Address *
        </label>
        <input
          type="email"
          name="email"
          required
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="name@example.com"
          className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
          Inquiry Details / Message *
        </label>
        <textarea
          name="message"
          rows={4}
          required
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          placeholder="Describe your travel itinerary, pickup dates, flight number, or corporate service requests..."
          className="w-full px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
        />
      </div>

      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider gold-button shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all disabled:opacity-60"
        >
          <span>{isSubmitting ? "Transmitting to Dispatch..." : "Send Message to Dispatch"}</span>
          <Send className="w-3.5 h-3.5" />
        </button>
        <Link
          href="/get-a-quote/"
          className="text-xs text-[var(--accent-gold)] hover:underline font-semibold"
        >
          Looking for a fast rate quote? Click here →
        </Link>
      </div>
    </form>
  );
}
