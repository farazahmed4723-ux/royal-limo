"use client";

import { useState } from "react";
import { Car, Info } from "lucide-react";
import CustomVehicleRequestModal from "./CustomVehicleRequestModal";

export default function CustomVehicleRequestBanner() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="mt-8 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-[var(--shadow-luxury)] transition-colors duration-300 text-left">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              <Car className="w-3.5 h-3.5" />
              <span>Custom Vehicle Concierge</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Looking for a Different Vehicle?
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Prefer a Cadillac Escalade, GMC Yukon, or another luxury vehicle? Let us know your preference, and we will do our best to arrange it for you, subject to availability.
            </p>
            <div className="flex items-start gap-2 pt-1 text-[11px] text-[var(--text-secondary)]">
              <Info className="w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0 mt-0.5" />
              <span>
                Requested vehicles are not company-owned inventory and are subject to availability and separate pricing confirmation. Standard Chevrolet Suburban pricing does not apply.
              </span>
            </div>
          </div>

          <div className="flex-shrink-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="px-6 py-3.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider gold-button-outline cursor-pointer whitespace-nowrap"
            >
              Request Your Preferred Vehicle
            </button>
          </div>
        </div>
      </div>

      <CustomVehicleRequestModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}
