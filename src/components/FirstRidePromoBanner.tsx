"use client";

import { useState } from "react";
import { Sparkles, Copy, Check, ArrowRight, X, Tag } from "lucide-react";
import { motion } from "framer-motion";

const PROMO_CODE = "ROYAL10";

export default function FirstRidePromoBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [claimed, setClaimed] = useState(false);

  if (dismissed) return null;

  const handleCopyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(PROMO_CODE).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleClaimOffer = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(PROMO_CODE).catch(() => {});
    }
    setClaimed(true);
    setTimeout(() => setClaimed(false), 3500);

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("royal12_claim_promo", { detail: { code: PROMO_CODE } })
      );
      const target =
        document.getElementById("booking-quote-engine") ||
        document.getElementById("booking-bar");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <motion.div
      data-testid="first-ride-promo-banner"
      initial={{ opacity: 0, y: -14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="hidden sm:block relative z-20 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 w-full mb-3 sm:mb-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#070B14]/95 via-[#13100A]/95 to-[#070B14]/95 border border-[#F5A623]/65 shadow-[0_12px_40px_rgba(245,166,35,0.22)] backdrop-blur-xl px-3.5 py-3 sm:px-6 sm:py-3.5">
        {/* Subtle animated golden shimmer glow */}
        <div className="pointer-events-none absolute -top-12 -left-12 w-56 h-36 rounded-full bg-[#F5A623]/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-10 w-64 h-36 rounded-full bg-[#F5A623]/15 blur-2xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pr-5 lg:pr-7">
          {/* Left: High-Impact 10% OFF Badge + Copy */}
          <div className="flex items-center gap-2.5 sm:gap-4 text-left">
            <div className="flex-shrink-0 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-gradient-to-br from-[#FFE08A] via-[#F5A623] to-[#C98212] text-black shadow-lg shadow-[#F5A623]/35 flex flex-col items-center justify-center leading-none">
              <span className="text-sm sm:text-xl font-black tracking-tight whitespace-nowrap">
                10% OFF
              </span>
              <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-widest mt-0.5 whitespace-nowrap">
                First Ride
              </span>
            </div>

            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5A623]/20 border border-[#F5A623]/50 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#F5A623]">
                  <Sparkles className="w-2.5 h-2.5 text-[#F5A623] animate-pulse" />
                  <span>New Rider VIP Offer</span>
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-white tracking-tight leading-snug">
                  Get 10% Off Your First Executive Black SUV Ride!
                </span>
              </div>
              <p className="hidden sm:block text-xs text-[#CBD5E1] leading-snug">
                Book our <strong className="text-white">Black SUV</strong> or <strong className="text-white">Black</strong> service for Pearson Airport (YYZ) or GTA travel &amp; unlock instant VIP welcome savings.
              </p>
            </div>
          </div>

          {/* Right: Copyable Promo Code + Claim CTA (Side-by-side on mobile!) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 flex-shrink-0 w-full lg:w-auto">
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy first-ride promo code"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-dashed border-[#F5A623]/70 text-[11px] sm:text-xs font-bold text-white transition-all cursor-pointer whitespace-nowrap"
            >
              <Tag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F5A623] flex-shrink-0" />
              <span className="text-[#CBD5E1] font-medium hidden xs:inline">Code:</span>
              <span className="font-mono tracking-wider text-[#F5A623] font-extrabold">
                {PROMO_CODE}
              </span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-white/70 flex-shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={handleClaimOffer}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-[#F5A623] via-[#FFB733] to-[#E5982A] hover:brightness-110 active:scale-95 text-black text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-lg shadow-[#F5A623]/35 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{claimed ? "Applied!" : "Claim 10% Off"}</span>
              <ArrowRight className="w-3.5 h-3.5 text-black flex-shrink-0" />
            </button>
          </div>
        </div>

        {/* Dismiss button */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss first ride offer banner"
          className="absolute top-2.5 right-2.5 p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
