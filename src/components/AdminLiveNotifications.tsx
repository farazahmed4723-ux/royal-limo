"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  X,
  ExternalLink,
  MessageSquare,
  Car,
  Phone,
  Mail,
  MapPin,
  Calendar,
  MessageCircle,
  Trash2,
} from "lucide-react";
import { buildTelHref, buildWhatsAppHref } from "@/lib/formValidation";

export interface LiveAdminBookingSummary {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle?: string;
  passengers: number;
  luggage: number;
  fareAmount: number;
  bookingStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  flightNumber?: string;
  specialRequests?: string | null;
}

export interface LiveAdminAlert {
  id: string;
  kind: "booking" | "offer" | "vehicle_request" | "inquiry";
  refId?: string;
  title: string;
  subtitle: string;
  timestamp: string;
  targetTab: "bookings" | "offers" | "vehicle-requests";
}

interface AdminLiveNotificationsProps {
  passcode: string;
  bookings: LiveAdminBookingSummary[];
  offerIds: string[];
  vehicleRequestIds: string[];
  onRefreshAll: () => void;
  onJumpToTab: (tab: "bookings" | "offers" | "vehicle-requests") => void;
  onFocusBooking?: (bookingRef: string) => void;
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
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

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
  bookings,
  offerIds,
  vehicleRequestIds,
  onRefreshAll,
  onJumpToTab,
  onFocusBooking,
}: AdminLiveNotificationsProps) {
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "ios_inapp">(() => {
    if (typeof window !== "undefined") {
      if ("Notification" in window) {
        return Notification.permission;
      }
      return "ios_inapp";
    }
    return "default";
  });
  const [inAppAlertsEnabled, setInAppAlertsEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alerts, setAlerts] = useState<LiveAdminAlert[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<LiveAdminAlert | null>(null);

  // Detail modal states when clicking any booking or message inside Notifications
  const [selectedBookingModal, setSelectedBookingModal] = useState<LiveAdminBookingSummary | null>(null);
  const [selectedInquiryModal, setSelectedInquiryModal] = useState<ContactInquiryItem | null>(null);

  const bookingsInitRef = useRef(false);
  const offersInitRef = useRef(false);
  const reqsInitRef = useRef(false);
  const inquiriesInitRef = useRef(false);
  const knownBookingIdsRef = useRef<Set<string>>(new Set());
  const knownOfferIdsRef = useRef<Set<string>>(new Set());
  const knownReqIdsRef = useRef<Set<string>>(new Set());
  const knownInquiryIdsRef = useRef<Set<string>>(new Set());

  const openAlertItem = useCallback(
    (alert: LiveAdminAlert) => {
      setPanelOpen(false);
      setActiveToast(null);
      setUnreadCount(0);

      if (alert.kind === "booking" && alert.refId) {
        const matched = bookings.find((b) => b.id === alert.refId);
        if (matched) {
          setSelectedBookingModal(matched);
        }
        onJumpToTab("bookings");
        if (onFocusBooking) onFocusBooking(alert.refId);
        return;
      }

      if (alert.kind === "inquiry" && alert.refId) {
        const matched = inquiries.find((q) => q.id === alert.refId);
        if (matched) {
          setSelectedInquiryModal(matched);
          return;
        }
      }

      onJumpToTab(alert.targetTab);
    },
    [bookings, inquiries, onJumpToTab, onFocusBooking]
  );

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
            openAlertItem(alert);
            n.close();
          };
        } catch {
          // Non-fatal
        }
      }
    },
    [soundEnabled, openAlertItem]
  );

  useEffect(() => {
    if (!bookingsInitRef.current && bookings.length > 0) {
      bookings.forEach((b) => knownBookingIdsRef.current.add(b.id));
      bookingsInitRef.current = true;
    }
  }, [bookings]);

  useEffect(() => {
    if (!offersInitRef.current && offerIds.length > 0) {
      offerIds.forEach((id) => knownOfferIdsRef.current.add(id));
      offersInitRef.current = true;
    }
  }, [offerIds]);

  useEffect(() => {
    if (!reqsInitRef.current && vehicleRequestIds.length > 0) {
      vehicleRequestIds.forEach((id) => knownReqIdsRef.current.add(id));
      reqsInitRef.current = true;
    }
  }, [vehicleRequestIds]);

  // Live 15-second polling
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

        // 1. Bookings
        const liveBookings = Array.isArray(bRes?.bookings) ? bRes.bookings : [];
        if (bRes?.success) {
          if (!bookingsInitRef.current) {
            liveBookings.forEach((b: { booking_ref?: string; id: string }) =>
              knownBookingIdsRef.current.add(b.booking_ref || b.id)
            );
            bookingsInitRef.current = true;
          } else {
            for (const b of liveBookings) {
              const bid = b.booking_ref || b.id;
              if (bid && !knownBookingIdsRef.current.has(bid)) {
                knownBookingIdsRef.current.add(bid);
                somethingNew = true;
                fireAlert({
                  id: `booking-${bid}`,
                  kind: "booking",
                  refId: bid,
                  title: `New Booking ${bid}`,
                  subtitle: `${b.customer_name || "Passenger"} • ${b.pickup_address || ""} ($${Number(b.total_fare || 0).toFixed(2)} CAD)`,
                  timestamp: new Date().toISOString(),
                  targetTab: "bookings",
                });
              }
            }
          }
        }

        // 2. Ride Offers
        const liveOffers = Array.isArray(oRes?.offers) ? oRes.offers : [];
        if (oRes?.success) {
          if (!offersInitRef.current) {
            liveOffers.forEach((o: { id: string }) => knownOfferIdsRef.current.add(o.id));
            offersInitRef.current = true;
          } else {
            for (const o of liveOffers) {
              if (o.id && !knownOfferIdsRef.current.has(o.id)) {
                knownOfferIdsRef.current.add(o.id);
                somethingNew = true;
                fireAlert({
                  id: `offer-${o.id}`,
                  kind: "offer",
                  refId: o.id,
                  title: `New Ride Offer ${o.id}`,
                  subtitle: `${o.customerName} proposed $${Number(o.proposedFare || 0).toFixed(2)} CAD`,
                  timestamp: new Date().toISOString(),
                  targetTab: "offers",
                });
              }
            }
          }
        }

        // 3. Custom Vehicle Requests
        const liveReqs = Array.isArray(vRes?.requests) ? vRes.requests : [];
        if (vRes?.success) {
          if (!reqsInitRef.current) {
            liveReqs.forEach((r: { id: string }) => knownReqIdsRef.current.add(r.id));
            reqsInitRef.current = true;
          } else {
            for (const r of liveReqs) {
              if (r.id && !knownReqIdsRef.current.has(r.id)) {
                knownReqIdsRef.current.add(r.id);
                somethingNew = true;
                fireAlert({
                  id: `vreq-${r.id}`,
                  kind: "vehicle_request",
                  refId: r.id,
                  title: `New Vehicle Request ${r.id}`,
                  subtitle: `${r.customerName} requested ${r.preferredVehicle}`,
                  timestamp: new Date().toISOString(),
                  targetTab: "vehicle-requests",
                });
              }
            }
          }
        }

        // 4. Contact Messages (silently seeded on first load)
        const liveInq = Array.isArray(cRes?.inquiries) ? (cRes.inquiries as ContactInquiryItem[]) : [];
        if (cRes?.success) {
          setInquiries(liveInq);
          if (!inquiriesInitRef.current) {
            liveInq.forEach((q) => knownInquiryIdsRef.current.add(q.id));
            inquiriesInitRef.current = true;
          } else {
            for (const q of liveInq) {
              if (q.id && !knownInquiryIdsRef.current.has(q.id)) {
                knownInquiryIdsRef.current.add(q.id);
                fireAlert({
                  id: `inq-${q.id}`,
                  kind: "inquiry",
                  refId: q.id,
                  title: `New Message from ${q.name}`,
                  subtitle: `${q.service_type || "Inquiry"}: ${q.message.slice(0, 80)}`,
                  timestamp: q.created_at || new Date().toISOString(),
                  targetTab: "bookings",
                });
              }
            }
          }
        }

        if (somethingNew) {
          onRefreshAll();
        }
      } catch {
        // non-fatal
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
    playLuxuryChime();
    setInAppAlertsEnabled(true);
    setSoundEnabled(true);

    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPermission("ios_inapp");
      setActiveToast({
        id: `ios-ready-${Date.now()}`,
        kind: "booking",
        title: "Live Sound & Banner Alerts Active",
        subtitle:
          "You will hear a bell chime & see instant alerts here. For iPhone lock-screen alerts, also watch your Gmail inbox.",
        timestamp: new Date().toISOString(),
        targetTab: "bookings",
      });
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === "granted") {
        new Notification("Royal 12 Admin Alerts Enabled", {
          body: "You will now receive instant alerts whenever a new booking, offer, or message arrives!",
          icon: "/icon.png",
        });
      }
    } catch {
      setNotifPermission("ios_inapp");
    }
  };

  const alertsActive = notifPermission === "granted" || inAppAlertsEnabled;
  const recentPendingBookings = bookings
    .filter((b) => b.bookingStatus === "Pending" || b.bookingStatus === "Pending Toll Review")
    .slice(0, 5);
  const badgeCount = unreadCount > 0 ? unreadCount : recentPendingBookings.length + inquiries.length;

  return (
    <>
      {/* Header Notification Controls */}
      <div className="relative flex items-center gap-1.5">
        {!alertsActive ? (
          <button
            type="button"
            onClick={() => void handleEnableBrowserNotifications()}
            className="px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-bold bg-[var(--accent-soft)] border border-[var(--accent-gold)]/50 text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BellRing className="w-3.5 h-3.5 animate-pulse" />
            <span>Enable Alerts</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="px-2.5 py-2 rounded-xl bg-[var(--bg-card)] border border-emerald-500/40 text-emerald-400 hover:border-[var(--accent-gold)] flex items-center gap-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            )}
            <span>{soundEnabled ? "Alerts ON" : "Muted"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setPanelOpen((o) => !o);
            setUnreadCount(0);
          }}
          className="relative p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors cursor-pointer"
          title="Open Notification Center — Bookings & Messages"
        >
          <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
          {badgeCount > 0 && (
            <span
              className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                unreadCount > 0 ? "bg-rose-500 text-white animate-bounce" : "bg-[var(--accent-gold)] text-black"
              }`}
            >
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )}
        </button>

        {/* Responsive Notification Center Dropdown */}
        {panelOpen && (
          <div className="fixed inset-x-3 top-24 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 z-50 rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/45 shadow-2xl p-4 space-y-3 text-left max-h-[75vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-gold)]">
                <BellRing className="w-4 h-4" />
                <span>Notifications &amp; Messages</span>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Live Session Alerts */}
            {alerts.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Just Arrived
                </div>
                {alerts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => openAlertItem(a)}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/40 hover:border-[var(--accent-gold)] text-xs space-y-0.5 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-[var(--text-primary)] flex items-center justify-between gap-2">
                      <span>{a.title}</span>
                      <span className="text-[10px] text-[var(--accent-gold)] flex items-center gap-0.5">
                        Open <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">{a.subtitle}</div>
                  </button>
                ))}
              </div>
            )}

            {/* 2. Pending Bookings (Clickable -> Opens Full Booking Modal + Highlights in Table) */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-1.5">
                <Car className="w-3 h-3" />
                <span>Pending Bookings ({recentPendingBookings.length}) — Tap to Open</span>
              </div>
              {recentPendingBookings.length === 0 ? (
                <div className="p-2.5 rounded-xl bg-[var(--bg-secondary)] text-[11px] text-[var(--text-secondary)]">
                  No pending bookings right now.
                </div>
              ) : (
                recentPendingBookings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBookingModal(b);
                      setPanelOpen(false);
                      onJumpToTab("bookings");
                      if (onFocusBooking) onFocusBooking(b.id);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-[11px] space-y-0.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-[var(--text-primary)]">
                      <span>
                        {b.id} • {b.customerName}
                      </span>
                      <span className="text-[var(--accent-gold)]">${b.fareAmount.toFixed(2)}</span>
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)] truncate">
                      {b.pickup} → {b.dropoff}
                    </div>
                    <div className="text-[10px] text-amber-400 flex items-center justify-between">
                      <span>
                        {b.date} at {b.time} ({b.vehicle || "Black SUV"})
                      </span>
                      <span className="underline">View Details →</span>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* 3. Website Contact Messages (Clickable -> Opens Full Message Modal) */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-[var(--accent-gold)]" />
                <span>Website Contact Messages ({inquiries.length}) — Tap to Open</span>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-2.5 rounded-xl bg-[var(--bg-secondary)] text-[11px] text-[var(--text-secondary)]">
                  No contact inquiries yet.
                </div>
              ) : (
                inquiries.slice(0, 8).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setSelectedInquiryModal(q);
                      setPanelOpen(false);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-[11px] space-y-0.5 cursor-pointer transition-colors"
                  >
                    <div className="flex justify-between font-bold text-[var(--text-primary)]">
                      <span>{q.name}</span>
                      <span className="text-[10px] font-normal text-[var(--accent-gold)]">Read →</span>
                    </div>
                    <div className="text-[10px] text-[var(--accent-gold)] truncate">
                      {q.email} {q.phone ? `• ${q.phone}` : ""}
                    </div>
                    <div className="text-[var(--text-secondary)] line-clamp-2">{q.message}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating In-App Gold Toast */}
      {activeToast && (
        <div className="fixed top-20 right-4 z-[80] max-w-sm w-[calc(100vw-2rem)] p-4 rounded-2xl bg-[var(--bg-card)] border-2 border-[var(--accent-gold)] shadow-2xl shadow-black/60 text-left space-y-2">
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
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-primary)] leading-snug">{activeToast.subtitle}</p>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => openAlertItem(activeToast)}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold gold-button cursor-pointer"
            >
              Open Now →
            </button>
          </div>
        </div>
      )}

      {/* Full Booking Detail Modal (Opens immediately when clicking any Booking Notification!) */}
      {selectedBookingModal && (
        <div
          className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedBookingModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/50 p-6 shadow-2xl text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-gold)]">
                  Reservation Details
                </span>
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {selectedBookingModal.id} — {selectedBookingModal.customerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingModal(null)}
                className="p-1.5 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-[var(--text-secondary)] block">Pickup</span>
                    <strong className="text-[var(--text-primary)]">{selectedBookingModal.pickup}</strong>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent-gold)] mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-[var(--text-secondary)] block">Drop-off</span>
                    <strong className="text-[var(--text-primary)]">{selectedBookingModal.dropoff}</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase text-[var(--text-secondary)] flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[var(--accent-gold)]" /> Schedule
                  </span>
                  <strong className="text-[var(--text-primary)] block mt-0.5">
                    {selectedBookingModal.date} • {selectedBookingModal.time}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase text-[var(--text-secondary)] block">Total Fare</span>
                  <strong className="text-[var(--accent-gold)] text-sm block mt-0.5">
                    ${selectedBookingModal.fareAmount.toFixed(2)} CAD
                  </strong>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Vehicle &amp; Capacity:</span>
                  <strong className="text-[var(--text-primary)]">
                    {selectedBookingModal.vehicle || "Black SUV"} ({selectedBookingModal.passengers} Pax,{" "}
                    {selectedBookingModal.luggage} Bags)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Payment:</span>
                  <strong className="text-[var(--text-primary)]">
                    {selectedBookingModal.paymentMethod} ({selectedBookingModal.paymentStatus})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Status:</span>
                  <strong className="text-amber-400">{selectedBookingModal.bookingStatus}</strong>
                </div>
                {selectedBookingModal.flightNumber && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Flight:</span>
                    <strong className="text-[var(--text-primary)]">{selectedBookingModal.flightNumber}</strong>
                  </div>
                )}
              </div>

              {selectedBookingModal.specialRequests && (
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase text-[var(--accent-gold)] font-bold block mb-1">
                    Route / Toll &amp; Chauffeur Notes
                  </span>
                  <p className="text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                    {selectedBookingModal.specialRequests}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
              {selectedBookingModal.phone && (
                <a
                  href={`tel:${selectedBookingModal.phone}`}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold gold-button inline-flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {selectedBookingModal.phone}</span>
                </a>
              )}
              {selectedBookingModal.email && (
                <a
                  href={`mailto:${selectedBookingModal.email}?subject=Royal%2012%20Limo%20Booking%20${encodeURIComponent(selectedBookingModal.id)}`}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold gold-button-outline inline-flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Customer</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full Website Contact Message Modal (Opens immediately when clicking any Contact Message!) */}
      {selectedInquiryModal && (() => {
        const callHref = buildTelHref(selectedInquiryModal.phone);
        const waHref = buildWhatsAppHref(
          selectedInquiryModal.phone,
          `Hello ${selectedInquiryModal.name}, this is Royal Twelve Limo following up on your flat-rate quote request.`
        );
        return (
          <div
            className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedInquiryModal(null)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/50 p-6 shadow-2xl text-left space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* TOP: Real Customer Name, Mobile Number, Email + Instant Call & WhatsApp Buttons */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-gold)]">
                    {selectedInquiryModal.service_type || "Flat-Rate Quote Inquiry"}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {selectedInquiryModal.name}
                  </h3>
                  {selectedInquiryModal.phone && (
                    <div className="text-sm font-bold text-[var(--accent-gold)]">
                      {selectedInquiryModal.phone}
                    </div>
                  )}
                  <div className="text-xs text-[var(--text-secondary)]">
                    <a
                      href={`mailto:${selectedInquiryModal.email}`}
                      className="hover:text-[var(--accent-gold)] underline"
                    >
                      {selectedInquiryModal.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInquiryModal(null)}
                  className="p-1.5 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Instant Call & WhatsApp Buttons RIGHT AT THE TOP */}
              <div className="grid grid-cols-2 gap-2">
                {callHref && (
                  <a
                    href={callHref}
                    className="py-2.5 px-3 rounded-xl text-xs font-extrabold gold-button inline-flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Customer</span>
                  </a>
                )}
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Received:</span>
                    <span className="text-[var(--text-primary)]">
                      {new Date(selectedInquiryModal.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase text-[var(--accent-gold)] font-bold block mb-1">
                    Full Trip &amp; Message Details
                  </span>
                  <p className="text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                    {selectedInquiryModal.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <a
                  href={`mailto:${selectedInquiryModal.email}?subject=Re:%20Royal%20Twelve%20Limo%20Flat-Rate%20Quote`}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold gold-button-outline inline-flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Customer</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const targetId = selectedInquiryModal.id;
                    try {
                      const res = await fetch(`/api/contact/?id=${encodeURIComponent(targetId)}`, {
                        method: "DELETE",
                        headers: { "x-admin-passcode": passcode },
                      });
                      if (res.ok) {
                        setInquiries((prev) => prev.filter((item) => item.id !== targetId));
                        setSelectedInquiryModal(null);
                      }
                    } catch {
                      // non-fatal
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/35 hover:bg-rose-500 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
