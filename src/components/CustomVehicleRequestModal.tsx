"use client";

import { useState, useEffect } from "react";
import { X, Car, CheckCircle2, Info, Calendar, Clock, MapPin, Users, Phone, Mail, User } from "lucide-react";

export interface CustomVehiclePrefill {
  preferredVehicle?: string;
  passengers?: number;
  pickup?: string;
  dropoff?: string;
  date?: string;
  time?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  additionalRequirements?: string;
}

interface CustomVehicleRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefill?: CustomVehiclePrefill;
}

const SUGGESTED_VEHICLES = [
  "Cadillac Escalade ESV",
  "GMC Yukon Denali",
  "Mercedes-Benz Sprinter Executive",
  "Lincoln Navigator L",
];

export default function CustomVehicleRequestModal({
  isOpen,
  onClose,
  prefill,
}: CustomVehicleRequestModalProps) {
  const [preferredVehicle, setPreferredVehicle] = useState(prefill?.preferredVehicle || "");
  const [passengers, setPassengers] = useState(prefill?.passengers || 2);
  const [pickup, setPickup] = useState(prefill?.pickup || "");
  const [dropoff, setDropoff] = useState(prefill?.dropoff || "");
  const [date, setDate] = useState(prefill?.date || "");
  const [time, setTime] = useState(prefill?.time || "14:00");
  const [customerName, setCustomerName] = useState(prefill?.customerName || "");
  const [customerPhone, setCustomerPhone] = useState(prefill?.customerPhone || "");
  const [customerEmail, setCustomerEmail] = useState(prefill?.customerEmail || "");
  const [additionalRequirements, setAdditionalRequirements] = useState(prefill?.additionalRequirements || "");
  const [preferredBudget, setPreferredBudget] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);

  // Sync prefill values whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      if (prefill?.preferredVehicle) setPreferredVehicle(prefill.preferredVehicle);
      if (prefill?.passengers) setPassengers(prefill.passengers);
      if (prefill?.pickup) setPickup(prefill.pickup);
      if (prefill?.dropoff) setDropoff(prefill.dropoff);
      if (prefill?.date) {
        setDate(prefill.date);
      } else {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setDate(tomorrow.toISOString().split("T")[0]);
      }
      if (prefill?.time) setTime(prefill.time);
      if (prefill?.customerName) setCustomerName(prefill.customerName);
      if (prefill?.customerPhone) setCustomerPhone(prefill.customerPhone);
      if (prefill?.customerEmail) setCustomerEmail(prefill.customerEmail);
      if (prefill?.additionalRequirements) setAdditionalRequirements(prefill.additionalRequirements);
      setErrorMsg(null);
      setSubmittedRef(null);
      setConfirmationMsg(null);
    }, 0);
    return () => clearTimeout(t);
  }, [isOpen, prefill]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (
      !preferredVehicle.trim() ||
      !pickup.trim() ||
      !dropoff.trim() ||
      !date ||
      !time ||
      !customerName.trim() ||
      !customerPhone.trim() ||
      !customerEmail.trim()
    ) {
      setErrorMsg("Please fill in all required fields before submitting your vehicle request.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/vehicle-requests/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredVehicle: preferredVehicle.trim(),
          passengers: Number(passengers) || 1,
          pickup: pickup.trim(),
          dropoff: dropoff.trim(),
          date,
          time,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          additionalRequirements: additionalRequirements.trim() || null,
          preferredBudget: preferredBudget ? parseFloat(preferredBudget) : null,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setErrorMsg(data.error || "Could not submit your request. Please try again.");
        return;
      }

      const reqRef = data.request?.id || "CVR-SUBMITTED";

      // Direct browser Formspree submission with clean URL-free fields
      await fetch("https://formspree.io/f/myewalgy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          requestRef: reqRef,
          preferredVehicle: preferredVehicle.trim(),
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim(),
          _replyto: customerEmail.trim(),
          pickup: pickup.trim(),
          dropoff: dropoff.trim(),
          date,
          time,
          passengers: String(Number(passengers) || 1),
          preferredBudget: preferredBudget ? `${preferredBudget} CAD` : "Open / Quote Requested",
          additionalRequirements: additionalRequirements.trim() || "None",
          _subject: `Custom Vehicle Request ${reqRef} from ${customerName.trim()}`,
        }),
      }).catch((err) => console.warn("Formspree vehicle request notice:", err));

      setSubmittedRef(reqRef);
      setConfirmationMsg(
        data.message ||
          "Thank you for your vehicle request. Our team will check availability and contact you with a personalized quotation."
      );
    } catch {
      setErrorMsg("Network error while submitting your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Request Your Preferred Vehicle"
    >
      <div className="relative w-full max-w-2xl my-auto max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 sm:p-8 shadow-[var(--shadow-luxury)] text-left transition-colors">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          aria-label="Close custom vehicle request form"
        >
          <X className="w-5 h-5" />
        </button>

        {submittedRef ? (
          <div className="py-6 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center text-emerald-500 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--border-subtle)]">
                Request Reference: {submittedRef}
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Custom Vehicle Request Received
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                {confirmationMsg}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-left text-xs space-y-1.5 max-w-md mx-auto">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Requested Vehicle:</span>
                <span className="font-bold text-[var(--accent-gold)] text-right">{preferredVehicle}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Schedule:</span>
                <span className="font-medium text-[var(--text-primary)] text-right">
                  {date} at {time}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Status:</span>
                <span className="font-semibold text-amber-500 text-right">
                  Pending Availability &amp; Custom Quote
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-7 py-3 rounded-full text-xs font-bold uppercase tracking-wider gold-button cursor-pointer"
            >
              Return to Website
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="pr-8">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--border-subtle)] mb-2">
                <Car className="w-3.5 h-3.5" />
                <span>Concierge Vehicle Sourcing • Subject to Availability</span>
              </span>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Request Your Preferred Vehicle
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Prefer a Cadillac Escalade, GMC Yukon, or another luxury vehicle? Let us know your preference, and we will do our best to arrange it for you, subject to availability.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-amber-500/35 text-[11px] text-[var(--text-secondary)] flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <span>
                Requested third-party or specialty vehicles are <strong>subject to availability</strong> and{" "}
                <strong>separate personalized pricing confirmation</strong>. No booking is automatically confirmed and no payment is collected upon submitting this request.
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Preferred Vehicle Make & Model */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)] mb-1.5">
                  Preferred Vehicle Make &amp; Model *
                </label>
                <input
                  type="text"
                  required
                  value={preferredVehicle}
                  onChange={(e) => setPreferredVehicle(e.target.value)}
                  placeholder="e.g. Cadillac Escalade ESV, GMC Yukon Denali, Mercedes Sprinter..."
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SUGGESTED_VEHICLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPreferredVehicle(v)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                        preferredVehicle === v
                          ? "bg-[var(--accent-gold)] text-black border-[var(--accent-gold)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pickup & Drop-off Locations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Pickup Location *
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      placeholder="Airport, hotel, or street address"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-8 pr-3 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Drop-off Location *
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={dropoff}
                      onChange={(e) => setDropoff(e.target.value)}
                      placeholder="Destination address"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-8 pr-3 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Date, Time & Passengers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Pickup Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Pickup Time *
                  </label>
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Passengers *
                  </label>
                  <div className="relative">
                    <Users className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={passengers}
                      onChange={(e) => setPassengers(parseInt(e.target.value, 10) || 1)}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              </div>

              {/* Customer Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Customer Name *
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+1 (416) 555-0192"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[var(--accent-gold)] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              </div>

              {/* Preferred Budget (Optional) & Additional Requirements */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Preferred Budget (CAD, Optional)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-[var(--accent-gold)]">$</span>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={preferredBudget}
                      onChange={(e) => setPreferredBudget(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-7 pr-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Additional Requirements
                  </label>
                  <input
                    type="text"
                    value={additionalRequirements}
                    onChange={(e) => setAdditionalRequirements(e.target.value)}
                    placeholder="Child seats, multiple stops, wedding ribbon, VIP meet & greet..."
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-500">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider gold-button cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting Request..." : "Submit Vehicle Request"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
