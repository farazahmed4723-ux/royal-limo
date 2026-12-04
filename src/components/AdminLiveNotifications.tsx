"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Bell, BellRing, Volume2, VolumeX, X, ExternalLink, MessageSquare } from "lucide-react";

export interface LiveAdminAlert {
  id: string;
  kind: "booking" | "offer" | "vehicle_request" | "inquiry";
  title: string;
  subtitle: string;
  timestamp: string;
  targetTab: "bookings" | "offers" | "vehicle-requests";
}

interface AdminLiveNotificationsProps {
  passcode: string;
  bookingIds: string[];
  offerIds: string[];
  vehicleRequestIds: string[];
  onRefreshAll: () => void;
  onJumpToTab: (tab: "bookings" | "offers" | "vehicle-requests") => void;
}

interface ContactInquiryItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  service_type?: string | null;
  message: string;
  created_at: string;
}

function playLuxuryChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Crisp two-tone royal bell chime (A5 -> E6)
    const tones = [
      { freq: 880, start: 0, dur: 0.22 },
      { freq: 1318.5, start: 0.16, dur: 0.35 },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(t.freq, now + t.start);
      gain.gain.setValueAtTime(0.001, now + t.start);
      gain.gain.exponentialRampToValueAtTime(0.22, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}

export default function AdminLiveNotifications({
  passcode,
  bookingIds,
  offerIds,
  vehicleRequestIds,
  onRefreshAll,
  onJumpToTab,
}: AdminLiveNotificationsProps) {
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "default";
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alerts, setAlerts] = useState<LiveAdminAlert[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<LiveAdminAlert | null>(null);

  const initializedRef = useRef(false);
  const knownBookingIdsRef = useRef<Set<string>>(new Set());
  const knownOfferIdsRef = useRef<Set<string>>(new Set());
  const knownReqIdsRef = useRef<Set<string>>(new Set());
  const knownInquiryIdsRef = useRef<Set<string>>(new Set());

  // Update browser tab title when unread notifications exist
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (unreadCount > 0) {
      document.title = `(${unreadCount} New!) Open Portal — Royal 12 Dispatch`;
    } else {
      document.title = "Royal 12 Limo — Executive Dispatch Admin";
    }
  }, [unreadCount]);

  const fireAlert = useCallback(
    (alert: LiveAdminAlert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 30));
      setUnreadCount((c) => c + 1);
      setActiveToast(alert);

      if (soundEnabled) {
        playLuxuryChime();
      }

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        try {
          const n = new Notification(`🔔 ${alert.title} — Open Admin Portal`, {
            body: `${alert.subtitle}\nClick to open Royal 12 Dispatch Portal`,
            icon: "/icon.png",
            tag: alert.id,
          });
          n.onclick = () => {
            window.focus();
            onJumpToTab(alert.targetTab);
            setUnreadCount(0);
            n.close();
          };
        } catch {
          // Non-fatal in restricted browsers
        }
      }
    },
    [soundEnabled, onJumpToTab]
  );

  // Sync baseline known IDs from parent props on first load
  useEffect(() => {
    if (!initializedRef.current && bookingIds.length > 0) {
      bookingIds.forEach((id) => knownBookingIdsRef.current.add(id));
      offerIds.forEach((id) => knownOfferIdsRef.current.add(id));
      vehicleRequestIds.forEach((id) => knownReqIdsRef.current.add(id));
      initializedRef.current = true;
    }
  }, [bookingIds, offerIds, vehicleRequestIds]);

  // Live 15-second background polling for new bookings, offers, vehicle requests & contact messages
  useEffect(() => {
    let active = true;

    const pollNow = async () => {
      try {
        const [bRes, oRes, vRes, cRes] = await Promise.all([
          fetch("/api/bookings/").then((r) => r.json()).catch(() => null),
          fetch("/api/offers/", { headers: { "x-admin-passcode": passcode } })
            .then((r) => r.json())
            .catch(() => null),
          fetch("/api/vehicle-requests/", { headers: { "x-admin-passcode": passcode } })
            .then((r) => r.json())
            .catch(() => null),
          fetch("/api/contact/", { headers: { "x-admin-passcode": passcode } })
            .then((r) => r.json())
            .catch(() => null),
        ]);

        if (!active) return;

        let somethingNew = false;

        // 1. Check new Bookings
        const liveBookings = Array.isArray(bRes?.bookings) ? bRes.bookings : [];
        if (liveBookings.length > 0) {
          if (!initializedRef.current) {
            liveBookings.forEach((b: { booking_ref?: string; id: string }) =>
              knownBookingIdsRef.current.add(b.booking_ref || b.id)
            );
          } else {
            for (const b of liveBookings) {
              const bid = b.booking_ref || b.id;
              if (bid && !knownBookingIdsRef.current.has(bid)) {
                knownBookingIdsRef.current.add(bid);
                somethingNew = true;
                fireAlert({
                  id: `booking-${bid}`,
                  kind: "booking",
                  title: `New Booking ${bid}`,
                  subtitle: `${b.customer_name || "Passenger"} • ${b.pickup_address || ""} ($${Number(b.total_fare || 0).toFixed(2)} CAD)`,
                  timestamp: new Date().toISOString(),
                  targetTab: "bookings",
                });
              }
            }
          }
        }

        // 2. Check new Ride Offers
        const liveOffers = Array.isArray(oRes?.offers) ? oRes.offers : [];
        for (const o of liveOffers) {
          if (!initializedRef.current) {
            knownOfferIdsRef.current.add(o.id);
          } else if (o.id && !knownOfferIdsRef.current.has(o.id)) {
            knownOfferIdsRef.current.add(o.id);
            somethingNew = true;
            fireAlert({
              id: `offer-${o.id}`,
              kind: "offer",
              title: `New Ride Offer ${o.id}`,
              subtitle: `${o.customerName} proposed $${Number(o.proposedFare || 0).toFixed(2)} CAD`,
              timestamp: new Date().toISOString(),
              targetTab: "offers",
            });
          }
        }

        // 3. Check new Custom Vehicle Requests
        const liveReqs = Array.isArray(vRes?.requests) ? vRes.requests : [];
        for (const r of liveReqs) {
          if (!initializedRef.current) {
            knownReqIdsRef.current.add(r.id);
          } else if (r.id && !knownReqIdsRef.current.has(r.id)) {
            knownReqIdsRef.current.add(r.id);
            somethingNew = true;
            fireAlert({
              id: `vreq-${r.id}`,
              kind: "vehicle_request",
              title: `New Vehicle Request ${r.id}`,
              subtitle: `${r.customerName} requested ${r.preferredVehicle}`,
              timestamp: new Date().toISOString(),
              targetTab: "vehicle-requests",
            });
          }
        }

        // 4. Check new Contact Messages
        const liveInq = Array.isArray(cRes?.inquiries) ? (cRes.inquiries as ContactInquiryItem[]) : [];
        setInquiries(liveInq);
        for (const q of liveInq) {
          if (knownInquiryIdsRef.current.size === 0 && !initializedRef.current) {
            knownInquiryIdsRef.current.add(q.id);
          } else if (!initializedRef.current) {
            knownInquiryIdsRef.current.add(q.id);
          } else if (q.id && !knownInquiryIdsRef.current.has(q.id)) {
            knownInquiryIdsRef.current.add(q.id);
            fireAlert({
              id: `inq-${q.id}`,
              kind: "inquiry",
              title: `New Message from ${q.name}`,
              subtitle: `${q.service_type || "Inquiry"}: ${q.message.slice(0, 80)}`,
              timestamp: q.created_at || new Date().toISOString(),
              targetTab: "bookings",
            });
          }
        }

        initializedRef.current = true;
        if (somethingNew) {
          onRefreshAll();
        }
      } catch {
        // non-fatal polling retry next tick
      }
    };

    const initialTimer = setTimeout(() => {
      void pollNow();
    }, 1500);
    const interval = setInterval(() => {
      void pollNow();
    }, 15_000);

    return () => {
      active = false;
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [passcode, fireAlert, onRefreshAll]);

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Browser notifications are not supported on this device.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      playLuxuryChime();
      new Notification("Royal 12 Admin Alerts Enabled 🔔", {
        body: "You will now receive instant alerts whenever a new booking, offer, or message arrives!",
        icon: "/icon.png",
      });
    }
  };

  return (
    <>
      {/* Header Notification Controls */}
      <div className="relative flex items-center gap-1.5">
        {notifPermission !== "granted" ? (
          <button
            type="button"
            onClick={() => void handleEnableBrowserNotifications()}
            className="px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-bold bg-[var(--accent-soft)] border border-[var(--accent-gold)]/50 text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="Turn on instant desktop & mobile popup alerts when new bookings or messages arrive"
          >
            <BellRing className="w-3.5 h-3.5 animate-pulse" />
            <span>Enable Alerts</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="p-2 rounded-xl bg-[var(--bg-card)] border border-emerald-500/40 text-emerald-400 hover:border-[var(--accent-gold)] transition-colors cursor-pointer"
            title={soundEnabled ? "Live Alerts Active (Sound ON — click to mute)" : "Live Alerts Active (Muted — click to unmute)"}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[var(--text-secondary)]" />}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setPanelOpen((o) => !o);
            setUnreadCount(0);
          }}
          className="relative p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors cursor-pointer"
          title="Open Notification Center & Contact Messages"
        >
          <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
          {(unreadCount > 0 || inquiries.length > 0) && (
            <span
              className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                unreadCount > 0 ? "bg-rose-500 text-white animate-bounce" : "bg-[var(--accent-gold)] text-black"
              }`}
            >
              {unreadCount > 0 ? unreadCount : inquiries.length}
            </span>
          )}
        </button>

        {/* Dropdown Notification Center + Live Contact Messages */}
        {panelOpen && (
          <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 z-50 rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/40 shadow-2xl p-4 space-y-3 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-gold)]">
                <BellRing className="w-4 h-4" />
                <span>Live Dispatch Alerts &amp; Messages</span>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {alerts.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Live Session Alerts
                </div>
                {alerts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      onJumpToTab(a.targetTab);
                      setPanelOpen(false);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/30 hover:border-[var(--accent-gold)] text-xs space-y-0.5 cursor-pointer"
                  >
                    <div className="font-bold text-[var(--text-primary)] flex items-center justify-between">
                      <span>{a.title}</span>
                      <ExternalLink className="w-3 h-3 text-[var(--accent-gold)]" />
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">{a.subtitle}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-[var(--accent-gold)]" />
                <span>Recent Website Contact Messages ({inquiries.length})</span>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-2.5 rounded-xl bg-[var(--bg-secondary)] text-[11px] text-[var(--text-secondary)]">
                  No contact inquiries yet. Auto-checking every 15 seconds...
                </div>
              ) : (
                inquiries.slice(0, 8).map((q) => (
                  <div
                    key={q.id}
                    className="p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] space-y-0.5"
                  >
                    <div className="flex justify-between font-bold text-[var(--text-primary)]">
                      <span>{q.name}</span>
                      <span className="text-[10px] font-normal text-[var(--text-secondary)]">
                        {new Date(q.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-[10px] text-[var(--accent-gold)]">
                      {q.email} {q.phone ? `• ${q.phone}` : ""}
                    </div>
                    <div className="text-[var(--text-secondary)] line-clamp-2">{q.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating In-App Gold Toast Notification */}
      {activeToast && (
        <div className="fixed top-20 right-4 z-[80] max-w-sm w-[calc(100vw-2rem)] p-4 rounded-2xl bg-[var(--bg-card)] border-2 border-[var(--accent-gold)] shadow-2xl shadow-black/60 text-left space-y-2 animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-gold)]">
              <BellRing className="w-4 h-4 animate-bounce" />
              <span>{activeToast.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-primary)] leading-snug">{activeToast.subtitle}</p>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onJumpToTab(activeToast.targetTab);
                setActiveToast(null);
                setUnreadCount(0);
              }}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold gold-button cursor-pointer"
            >
              Open Now →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
