"use client";

import { usePathname } from "next/navigation";
import { Phone, MessageCircle } from "lucide-react";

export default function MobileStickyBar() {
  const pathname = usePathname();

  // Do not show customer call/WhatsApp sticky bar on admin console
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-card)]/95 backdrop-blur-xl border-t border-[var(--accent-gold)]/40 px-3 py-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
      role="region"
      aria-label="Quick Contact Actions"
    >
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <a
          href="tel:+14372149283"
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold uppercase tracking-wider gold-button shadow-md active:scale-95 transition-transform"
        >
          <Phone className="w-4 h-4 flex-shrink-0" />
          <span>Call (437) 214-9283</span>
        </a>
        <a
          href="https://wa.me/14372149283?text=Hello%20Royal%20Twelve%20Limo%2C%20I%20would%20like%20an%20immediate%20flat-rate%20quote."
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white shadow-md active:scale-95 transition-transform"
        >
          <MessageCircle className="w-4 h-4 flex-shrink-0" />
          <span>WhatsApp 24/7</span>
        </a>
      </div>
    </div>
  );
}
