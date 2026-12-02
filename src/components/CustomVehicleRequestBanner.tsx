"use client";

const WHATSAPP_REQUEST_URL =
  "https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20am%20looking%20for%20a%20different%20vehicle%20and%20would%20like%20to%20share%20my%20requirements.";

export default function CustomVehicleRequestBanner() {
  return (
    <div className="mt-8 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-[var(--shadow-luxury)] transition-colors duration-300 text-left">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          Looking for a different vehicle? Contact us with your requirements, and we&rsquo;ll do our best to arrange your preferred vehicle, subject to availability.
        </p>

        <div className="flex-shrink-0">
          <a
            href={WHATSAPP_REQUEST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider gold-button-outline cursor-pointer whitespace-nowrap"
          >
            Request Another Vehicle
          </a>
        </div>
      </div>
    </div>
  );
}
