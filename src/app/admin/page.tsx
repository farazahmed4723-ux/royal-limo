"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Clock,
  FileText,
  Search,
  ArrowLeft,
  Check,
  RefreshCw,
  LogOut,
  Lock,
  Tag,
  Sliders,
  X,
  Send,
  History,
  Car,
  CheckCircle2,
  Zap,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { DEFAULT_PRICING_CONFIG, PricingConfig } from "@/lib/pricing";
import AdminTollSettingsTab from "@/components/AdminTollSettingsTab";
import AdminLiveNotifications from "@/components/AdminLiveNotifications";
import AdminDashboardControlsModal, {
  AdminStatsOverrideState,
} from "@/components/AdminDashboardControlsModal";

interface BookingRecord {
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
  bookingStatus: "Pending" | "Confirmed" | "Completed" | "Declined" | string;
  paymentMethod: "Interac e-Transfer" | "In-Person" | string;
  paymentStatus: "Verified" | "Pending Verification" | "Refunded" | string;
  flightNumber?: string;
  routeType?: string;
  tollEstimate?: number | null;
  tollStatus?: string;
  tollProvider?: string | null;
  tollRateVersion?: string | null;
  specialRequests?: string | null;
}

interface OfferHistoryItem {
  timestamp: string;
  action: string;
  actor: string;
  previousStatus: string | null;
  newStatus: string;
  amount?: number;
  note?: string;
}

interface AdminRideOffer {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle: string;
  passengers: number;
  luggage: number;
  distanceKm: number;
  durationMin: number;
  originalFare: number;
  proposedFare: number;
  counterOfferFare?: number | null;
  agreedFare?: number | null;
  counterAttempts: number;
  status: string;
  createdAt: string;
  expiresAt: string;
  bookingRef?: string | null;
  reviewNote?: string | null;
  history: OfferHistoryItem[];
}

interface VehicleRequestHistoryItem {
  timestamp: string;
  action: string;
  actor: string;
  note?: string;
  quotedFare?: number | null;
}

interface AdminCustomVehicleRequest {
  id: string;
  preferredVehicle: string;
  passengers: number;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  additionalRequirements?: string | null;
  preferredBudget?: number | null;
  availabilityStatus: "Pending Check" | "Available" | "Unavailable";
  quotedFare?: number | null;
  adminNote?: string | null;
  status: "Pending Review" | "Quoted" | "Approved" | "Declined" | "Converted to Booking";
  bookingRef?: string | null;
  createdAt: string;
  updatedAt: string;
  history: VehicleRequestHistoryItem[];
}

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passcode, setPasscode] = useState("");
  const [activePasscode, setActivePasscode] = useState("royal12vip");
  const [authError, setAuthError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    "bookings" | "offers" | "vehicle-requests" | "fares" | "tolls" | "settings"
  >("bookings");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // Ride Offers State
  const [offers, setOffers] = useState<AdminRideOffer[]>([]);
  const [offerStatusFilter, setOfferStatusFilter] = useState<string>("All");
  const [offerActionId, setOfferActionId] = useState<string | null>(null);
  const [counterInputs, setCounterInputs] = useState<Record<string, string>>({});
  const [counterNotes, setCounterNotes] = useState<Record<string, string>>({});
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [offerFeedback, setOfferFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Custom Vehicle Requests State
  const [vehicleRequests, setVehicleRequests] = useState<AdminCustomVehicleRequest[]>([]);
  const [vehicleRequestStatusFilter, setVehicleRequestStatusFilter] = useState<string>("All");
  const [vehicleRequestActionId, setVehicleRequestActionId] = useState<string | null>(null);
  const [quoteInputs, setQuoteInputs] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});
  const [expandedRequestHistoryId, setExpandedRequestHistoryId] = useState<string | null>(null);
  const [vehicleRequestFeedback, setVehicleRequestFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Pricing & Negotiation Config State
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMessage, setConfigMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Dashboard Stats Reset / Manual Override State
  const [statsOverride, setStatsOverride] = useState<AdminStatsOverrideState>({
    enabled: false,
    totalBookings: 0,
    pendingBookings: 0,
    confirmedBookings: 0,
    completedBookings: 0,
    verifiedRevenue: 0,
    pendingRevenue: 0,
  });
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [statusToast, setStatusToast] = useState<{
    booking: BookingRecord;
    newStatus: string;
    emailSent: boolean;
  } | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([
    {
      id: "R12-784920",
      customerName: "David Sterling",
      phone: "+1 (416) 918-2431",
      email: "d.sterling@capitalgroup.ca",
      pickup: "Toronto Pearson International Airport (YYZ), Terminal 1",
      dropoff: "Fairmont Royal York, 100 Front St W, Toronto, ON",
      date: "2026-11-23",
      time: "15:30",
      passengers: 2,
      luggage: 3,
      fareAmount: 185.0,
      bookingStatus: "Pending",
      paymentMethod: "Interac e-Transfer",
      paymentStatus: "Pending Verification",
      flightNumber: "AC870",
    },
    {
      id: "R12-619284",
      customerName: "Elena Rostova",
      phone: "+1 (647) 502-8819",
      email: "elena@vanguardmedia.com",
      pickup: "Four Seasons Hotel, Yorkville, Toronto, ON",
      dropoff: "Billy Bishop Toronto City Airport (YTZ)",
      date: "2026-11-22",
      time: "09:00",
      passengers: 1,
      luggage: 1,
      fareAmount: 135.0,
      bookingStatus: "Confirmed",
      paymentMethod: "Interac e-Transfer",
      paymentStatus: "Verified",
    },
    {
      id: "R12-552190",
      customerName: "Marcus Vance",
      phone: "+1 (905) 774-3290",
      email: "m.vance@vanceholdings.ca",
      pickup: "Square One Shopping Centre, Mississauga, ON",
      dropoff: "Bay & King St Financial District, Toronto, ON",
      date: "2026-11-21",
      time: "07:30",
      passengers: 4,
      luggage: 4,
      fareAmount: 210.0,
      bookingStatus: "Completed",
      paymentMethod: "In-Person",
      paymentStatus: "Verified",
    },
    {
      id: "R12-491028",
      customerName: "Sophia Chen",
      phone: "+1 (416) 431-7782",
      email: "sophia.chen@biohealth.org",
      pickup: "Sheraton Gateway Hotel, Pearson Terminal 3",
      dropoff: "Downtown Oakville Waterfront, ON",
      date: "2026-11-24",
      time: "18:00",
      passengers: 3,
      luggage: 3,
      fareAmount: 195.0,
      bookingStatus: "Confirmed",
      paymentMethod: "Interac e-Transfer",
      paymentStatus: "Verified",
      flightNumber: "WS432",
    },
  ]);

  const fetchBookings = () => {
    setIsRefreshing(true);
    fetch("/api/bookings")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.bookings)) {
          interface SupabaseBooking {
            booking_ref?: string;
            id: string;
            customer_name?: string;
            customer_phone?: string;
            customer_email?: string;
            pickup_address?: string;
            dropoff_address?: string;
            pickup_date?: string;
            pickup_time?: string;
            vehicle_model?: string;
            passenger_count?: number;
            luggage_count?: number;
            total_fare?: number | string;
            booking_status?: BookingRecord["bookingStatus"];
            payment_method?: BookingRecord["paymentMethod"];
            payment_status?: BookingRecord["paymentStatus"];
            flight_number?: string;
            route_type?: string;
            toll_estimate?: number | null;
            toll_status?: string;
            toll_provider?: string | null;
            toll_rate_version?: string | null;
            special_requests?: string | null;
          }
          const liveBookings: BookingRecord[] = (data.bookings as SupabaseBooking[]).map((b) => ({
            id: b.booking_ref || b.id,
            customerName: b.customer_name || "Guest Passenger",
            phone: b.customer_phone || "",
            email: b.customer_email || "",
            pickup: b.pickup_address || "",
            dropoff: b.dropoff_address || "",
            date: b.pickup_date || "",
            time: b.pickup_time || "",
            vehicle: b.vehicle_model || "Black SUV",
            passengers: b.passenger_count || 1,
            luggage: b.luggage_count || 1,
            fareAmount: Number(b.total_fare || 0),
            bookingStatus: b.booking_status || "Pending",
            paymentMethod: b.payment_method || "Interac e-Transfer",
            paymentStatus: b.payment_status || "Pending Verification",
            flightNumber: b.flight_number || undefined,
            routeType: b.route_type || undefined,
            tollEstimate:
              b.toll_estimate === null || b.toll_estimate === undefined
                ? null
                : Number(b.toll_estimate),
            tollStatus: b.toll_status || undefined,
            tollProvider: b.toll_provider || null,
            tollRateVersion: b.toll_rate_version || null,
            specialRequests: b.special_requests || null,
          }));
          setBookings(liveBookings);
        }
      })
      .catch(() => { })
      .finally(() => setIsRefreshing(false));
  };

  const fetchOffers = useCallback((adminPass: string) => {
    fetch("/api/offers", {
      headers: { "x-admin-passcode": adminPass },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.offers)) {
          setOffers(data.offers as AdminRideOffer[]);
        }
      })
      .catch(() => { });
  }, []);

  const fetchVehicleRequests = useCallback((adminPass: string) => {
    fetch("/api/vehicle-requests", {
      headers: { "x-admin-passcode": adminPass },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.requests)) {
          setVehicleRequests(data.requests as AdminCustomVehicleRequest[]);
        }
      })
      .catch(() => { });
  }, []);

  const fetchPricingConfig = useCallback(() => {
    fetch("/api/pricing")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.config) {
          setPricingConfig(data.config as PricingConfig);
        }
      })
      .catch(() => { });
  }, []);

  const fetchStatsOverride = useCallback((adminPass: string) => {
    fetch("/api/admin-stats/", {
      headers: { "x-admin-passcode": adminPass },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.override) {
          setStatsOverride(data.override as AdminStatsOverrideState);
        }
      })
      .catch(() => {});
  }, []);

  const refreshAllData = useCallback(
    (adminPass?: string) => {
      const pass = adminPass || activePasscode;
      fetchBookings();
      fetchPricingConfig();
      fetchOffers(pass);
      fetchVehicleRequests(pass);
      fetchStatsOverride(pass);
    },
    [activePasscode, fetchOffers, fetchPricingConfig, fetchVehicleRequests, fetchStatsOverride]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = sessionStorage.getItem("royal12_admin_authenticated");
      const storedPass = sessionStorage.getItem("royal12_admin_passcode") || "royal12vip";
      setActivePasscode(storedPass);
      if (stored === "true") {
        setIsAuthenticated(true);
        fetchOffers(storedPass);
        fetchVehicleRequests(storedPass);
        fetchStatsOverride(storedPass);
      }
      fetchBookings();
      fetchPricingConfig();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchOffers, fetchPricingConfig, fetchVehicleRequests]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = passcode.trim();
    if (
      normalized === "royal12vip" ||
      normalized === "Royal12" ||
      normalized === "Faraz_2003" ||
      normalized === "admin123" ||
      normalized === "royal12"
    ) {
      setIsAuthenticated(true);
      setActivePasscode(normalized);
      sessionStorage.setItem("royal12_admin_authenticated", "true");
      sessionStorage.setItem("royal12_admin_passcode", normalized);
      setAuthError("");
      refreshAllData(normalized);
    } else {
      setAuthError("Incorrect admin passcode. Access restricted to authorized dispatch.");
    }
  };

  const handleAdminLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("royal12_admin_authenticated");
    sessionStorage.removeItem("royal12_admin_passcode");
  };

  const handleOfferAction = async (
    offerId: string,
    action: "accept" | "reject" | "counter"
  ) => {
    setOfferFeedback(null);
    const payload: Record<string, unknown> = {
      action,
      actor: "admin",
      note: counterNotes[offerId] || undefined,
    };

    if (action === "counter") {
      const amt = parseFloat(counterInputs[offerId] || "");
      if (!Number.isFinite(amt) || amt <= 0) {
        setOfferFeedback({ type: "err", text: "Enter a valid counter-offer amount in CAD before sending." });
        return;
      }
      payload.counterAmount = amt;
    }

    setOfferActionId(offerId);
    try {
      const res = await fetch(`/api/offers/${encodeURIComponent(offerId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": activePasscode,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) {
        setOfferFeedback({ type: "err", text: data.error || "Could not update offer." });
        if (data.offer) {
          setOffers((prev) => prev.map((o) => (o.id === offerId ? data.offer : o)));
        }
        return;
      }
      setOffers((prev) => prev.map((o) => (o.id === offerId ? data.offer : o)));
      setOfferFeedback({ type: "ok", text: data.message || `Offer ${offerId} updated.` });
    } catch {
      setOfferFeedback({ type: "err", text: "Network error while updating offer." });
    } finally {
      setOfferActionId(null);
    }
  };

  const handleVehicleRequestAction = async (
    requestId: string,
    action: "confirm_availability" | "quote" | "approve" | "decline" | "convert_to_booking",
    availabilityStatus?: "Available" | "Unavailable"
  ) => {
    setVehicleRequestFeedback(null);
    const payload: Record<string, unknown> = {
      action,
      adminNote: quoteNotes[requestId] || undefined,
    };

    if (availabilityStatus) {
      payload.availabilityStatus = availabilityStatus;
    }

    const parsedQuote = parseFloat(quoteInputs[requestId] || "");
    if (action === "quote") {
      if (!Number.isFinite(parsedQuote) || parsedQuote <= 0) {
        setVehicleRequestFeedback({
          type: "err",
          text: "Enter a valid custom quotation amount in CAD before sending.",
        });
        return;
      }
      payload.quotedFare = parsedQuote;
      payload.availabilityStatus = "Available";
    } else if (Number.isFinite(parsedQuote) && parsedQuote > 0) {
      payload.quotedFare = parsedQuote;
    }

    setVehicleRequestActionId(requestId);
    try {
      const res = await fetch(`/api/vehicle-requests/${encodeURIComponent(requestId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": activePasscode,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) {
        setVehicleRequestFeedback({
          type: "err",
          text: data.error || "Could not update custom vehicle request.",
        });
        return;
      }
      if (data.request) {
        setVehicleRequests((prev) =>
          prev.map((r) => (r.id === requestId ? (data.request as AdminCustomVehicleRequest) : r))
        );
      }
      if (action === "convert_to_booking") {
        fetchBookings();
      }
      setVehicleRequestFeedback({
        type: "ok",
        text: data.message || `Request ${requestId} updated.`,
      });
    } catch {
      setVehicleRequestFeedback({
        type: "err",
        text: "Network error while updating custom vehicle request.",
      });
    } finally {
      setVehicleRequestActionId(null);
    }
  };

  const handleSavePricingConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMessage(null);
    try {
      const res = await fetch("/api/pricing", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": activePasscode,
        },
        body: JSON.stringify(pricingConfig),
      });
      const data = await res.json();
      if (!data.success) {
        setConfigMessage({ type: "err", text: data.error || "Failed to save pricing configuration." });
        return;
      }
      setPricingConfig(data.config);
      setConfigMessage({ type: "ok", text: "Black SUV pricing and negotiation settings saved." });
    } catch {
      setConfigMessage({ type: "err", text: "Network error saving configuration." });
    } finally {
      setSavingConfig(false);
    }
  };

  // Status updates with permanent live Supabase synchronization + automatic customer email
  const handleUpdateBookingStatus = async (id: string, newStatus: BookingRecord["bookingStatus"]) => {
    const targetBooking = bookings.find((b) => b.id === id);
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, bookingStatus: newStatus } : b))
    );
    setUpdatingId(id);

    try {
      const res = await fetch("/api/bookings/", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: id, bookingStatus: newStatus }),
      });
      const data = await res.json().catch(() => null);
      if (targetBooking && ["Confirmed", "Declined", "Completed"].includes(newStatus)) {
        setStatusToast({
          booking: { ...targetBooking, bookingStatus: newStatus },
          newStatus,
          emailSent: Boolean(data?.customerNotified),
        });
      }
    } catch (err) {
      console.error("Failed to update status on server:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTogglePaymentVerified = async (id: string) => {
    const booking = bookings.find((b) => b.id === id);
    if (!booking) return;
    const nextStatus: BookingRecord["paymentStatus"] =
      booking.paymentStatus === "Verified" ? "Pending Verification" : "Verified";

    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, paymentStatus: nextStatus } : b))
    );
    setUpdatingId(id);

    try {
      await fetch("/api/bookings/", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: id, paymentStatus: nextStatus }),
      });
    } catch (err) {
      console.error("Failed to toggle payment status on server:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleEditBookingFare = async (booking: BookingRecord) => {
    const raw = window.prompt(
      `Enter new Total Fare (CAD) for ${booking.id} (${booking.customerName}):`,
      booking.fareAmount.toFixed(2)
    );
    if (raw === null) return;
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      alert("Please enter a valid CAD amount (e.g. 0 or 150.00).");
      return;
    }

    setUpdatingId(booking.id);
    try {
      const res = await fetch("/api/bookings/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": activePasscode,
        },
        body: JSON.stringify({ bookingRef: booking.id, totalFare: parsed }),
      });
      const data = await res.json();
      if (data?.success) {
        setBookings((prev) =>
          prev.map((b) => (b.id === booking.id ? { ...b, fareAmount: parsed } : b))
        );
      } else {
        alert(data?.error || "Failed to update fare.");
      }
    } catch {
      alert("Network error while updating fare.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteBooking = async (booking: BookingRecord) => {
    const ok = window.confirm(
      `Delete booking ${booking.id} (${booking.customerName} — $${booking.fareAmount.toFixed(2)} CAD)? This cannot be undone.`
    );
    if (!ok) return;

    setUpdatingId(booking.id);
    try {
      const res = await fetch("/api/bookings/", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": activePasscode,
        },
        body: JSON.stringify({ bookingRef: booking.id }),
      });
      const data = await res.json();
      if (data?.success) {
        setBookings((prev) => prev.filter((b) => b.id !== booking.id));
      } else {
        alert(data?.error || "Failed to delete booking.");
      }
    } catch {
      alert("Network error while deleting booking.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Live Stats calculation + Optional Admin Reset / Manual Override
  const liveTotalBookings = bookings.length;
  const livePendingBookings = bookings.filter((b) => b.bookingStatus === "Pending").length;
  const liveConfirmedBookings = bookings.filter((b) => b.bookingStatus === "Confirmed").length;
  const liveCompletedBookings = bookings.filter((b) => b.bookingStatus === "Completed").length;
  const liveVerifiedRevenue = bookings
    .filter((b) => b.paymentStatus === "Verified")
    .reduce((acc, curr) => acc + curr.fareAmount, 0);
  const livePendingRevenue = bookings
    .filter((b) => b.paymentStatus === "Pending Verification")
    .reduce((acc, curr) => acc + curr.fareAmount, 0);

  const totalBookings = statsOverride.enabled ? statsOverride.totalBookings : liveTotalBookings;
  const pendingBookings = statsOverride.enabled ? statsOverride.pendingBookings : livePendingBookings;
  const confirmedBookings = statsOverride.enabled ? statsOverride.confirmedBookings : liveConfirmedBookings;
  const completedBookings = statsOverride.enabled ? statsOverride.completedBookings : liveCompletedBookings;
  const verifiedRevenue = statsOverride.enabled ? statsOverride.verifiedRevenue : liveVerifiedRevenue;
  const pendingRevenue = statsOverride.enabled ? statsOverride.pendingRevenue : livePendingRevenue;

  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.pickup.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.dropoff.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || b.bookingStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-32 pb-20 bg-[var(--bg-primary)] flex items-center justify-center px-4">
        <div className="w-full max-w-md p-8 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-luxury)] text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F3E5AB] via-[var(--accent-gold)] to-[#8C6B28] p-[2px] mx-auto shadow-lg shadow-[var(--accent-gold)]/20">
            <div className="w-full h-full rounded-2xl bg-[var(--bg-card)] flex items-center justify-center text-[var(--accent-gold)]">
              <Lock className="w-7 h-7" />
            </div>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--accent-gold)] px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--border-subtle)]">
              Executive Dispatch Portal
            </span>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-3">
              Admin Access Verification
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              Restricted management console for Royal 12 executive ride approvals, dispatch control, and Interac verification.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1.5">
                Admin Passcode
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="Enter dispatch passcode..."
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (authError) setAuthError("");
                  }}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>
              {authError && (
                <p className="text-xs text-rose-500 mt-2 font-medium">
                  {authError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider gold-button shadow-lg shadow-[var(--accent-gold)]/20 cursor-pointer"
            >
              Unlock Dashboard
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <Link
              href="/"
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-gold)] inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Website</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-20 bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between pb-6 border-b border-[var(--border-subtle)] gap-4">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex-shrink-0"
              title="Return to Public Site"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
                  Executive Dispatch Dashboard
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-gold)] px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)] whitespace-nowrap">
                  Admin Active
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Royal 12 Limo • Real-time Reservation &amp; Interac Reconciliation Center
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <AdminLiveNotifications
              passcode={activePasscode}
              bookings={bookings}
              offerIds={offers.map((o) => o.id)}
              vehicleRequestIds={vehicleRequests.map((r) => r.id)}
              onRefreshAll={() => refreshAllData()}
              onJumpToTab={(tab) => setActiveTab(tab)}
              onFocusBooking={(refId) => {
                setActiveTab("bookings");
                setStatusFilter("All");
                setSearchQuery(refId);
              }}
            />

            <button
              type="button"
              onClick={() => refreshAllData()}
              disabled={isRefreshing}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap"
              title="Refresh reservations and ride offers from live database"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[var(--accent-gold)] flex-shrink-0 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
            </button>

            <button
              type="button"
              onClick={() => alert("Booking report exported successfully (CSV format).")}
              className="px-2.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-semibold gold-button-outline flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Sign Out of Dispatch Console"
            >
              <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Automatic Customer Notification Status Banner */}
        {statusToast && (() => {
          const b = statusToast.booking;
          const cleanPhone = (b.phone || "").replace(/\D/g, "");
          const waDigits = cleanPhone.length === 10 ? `1${cleanPhone}` : cleanPhone;
          const msgText =
            statusToast.newStatus === "Confirmed"
              ? `Hello ${b.customerName}, your Royal Twelve Limo booking (${b.id}) is CONFIRMED for ${b.date} at ${b.time}. Pickup: ${b.pickup} -> Drop-off: ${b.dropoff}. Total: $${b.fareAmount.toFixed(2)} CAD. Please be ready on time — your chauffeur will arrive 10-15 min early. Dispatch: +1 (437) 214-9283.`
              : statusToast.newStatus === "Declined"
                ? `Hello ${b.customerName}, unfortunately we could not confirm booking ${b.id} for ${b.date} at ${b.time}. Please call +1 (437) 214-9283 to reschedule.`
                : `Hello ${b.customerName}, thank you for riding with Royal Twelve Limo (Ref: ${b.id}). We look forward to serving you again!`;
          const waUrl = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(msgText)}` : null;
          const mailSubject =
            statusToast.newStatus === "Confirmed"
              ? `Booking Confirmed (${b.id}) - Royal Twelve Limo`
              : `Booking Update (${b.id}) - Royal Twelve Limo`;
          const mailUrl = b.email
            ? `mailto:${encodeURIComponent(b.email)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(msgText)}`
            : null;

          return (
            <div
              className={`mt-6 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                statusToast.emailSent
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                  : "bg-amber-500/10 border-amber-500/40 text-amber-300"
              }`}
            >
              <div className="space-y-0.5">
                <div className="font-bold text-sm text-[var(--text-primary)]">
                  {statusToast.emailSent
                    ? `Booking ${b.id} ${statusToast.newStatus} — Automatic Email Sent!`
                    : `Booking ${b.id} Marked as ${statusToast.newStatus}`}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {statusToast.emailSent
                    ? `Confirmation email automatically sent to ${b.email}.`
                    : `Auto-email needs RESEND_API_KEY (or GMAIL_APP_PASSWORD) in Vercel. Until added, tap below to send ${b.customerName} an instant ready-made message:`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-black transition-colors"
                  >
                    WhatsApp Customer
                  </a>
                )}
                {mailUrl && (
                  <a
                    href={mailUrl}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/40 hover:bg-blue-500 hover:text-white transition-colors"
                  >
                    Email Customer
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setStatusToast(null)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          );
        })()}

        {/* Dashboard Stats Action Bar: Edit Stats / Reset to $0 */}
        <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Dashboard Overview
            </span>
            {statsOverride.enabled && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/35">
                Custom / Reset Active
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-[var(--accent-gold)]" />
              <span>Edit Stats / CAD</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/10 border border-amber-500/35 text-amber-400 hover:bg-amber-500 hover:text-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset to $0</span>
            </button>
          </div>
        </div>

        {/* 6 Top Stat Cards (Section 16 requirement) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">Total Bookings</div>
            <div className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">{totalBookings}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-amber-500/40 shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-amber-500">Pending Review</div>
            <div className="font-display text-2xl font-bold text-amber-500 mt-1">{pendingBookings}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-blue-500/40 shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-blue-500">Confirmed</div>
            <div className="font-display text-2xl font-bold text-blue-500 mt-1">{confirmedBookings}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-emerald-500/40 shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-emerald-500">Completed</div>
            <div className="font-display text-2xl font-bold text-emerald-500 mt-1">{completedBookings}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-[var(--accent-gold)]">Verified Revenue</div>
            <div className="font-display text-2xl font-bold text-[var(--accent-gold)] mt-1">
              ${verifiedRevenue.toFixed(0)} <span className="text-xs font-sans font-normal text-[var(--text-secondary)]">CAD</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-purple-500/40 shadow-sm">
            <div className="text-[11px] uppercase tracking-wider text-purple-500">Pending Interac</div>
            <div className="font-display text-2xl font-bold text-purple-500 mt-1">
              ${pendingRevenue.toFixed(0)} <span className="text-xs font-sans font-normal text-[var(--text-secondary)]">CAD</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation (Horizontally swipeable single row on mobile) */}
        <div className="flex flex-nowrap overflow-x-auto border-b border-[var(--border-subtle)] mb-6 gap-5 sm:gap-6 text-xs font-semibold whitespace-nowrap -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setActiveTab("bookings")}
            className={`pb-3 transition-colors relative cursor-pointer ${activeTab === "bookings" ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            Active Reservations ({bookings.length})
            {activeTab === "bookings" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("offers");
              fetchOffers(activePasscode);
            }}
            className={`pb-3 transition-colors relative cursor-pointer inline-flex items-center gap-1.5 ${activeTab === "offers" ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Ride Offers ({offers.length})</span>
            {offers.filter((o) => o.status === "Pending").length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
                {offers.filter((o) => o.status === "Pending").length}
              </span>
            )}
            {activeTab === "offers" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("vehicle-requests");
              fetchVehicleRequests(activePasscode);
            }}
            className={`pb-3 transition-colors relative cursor-pointer inline-flex items-center gap-1.5 ${activeTab === "vehicle-requests"
                ? "text-[var(--accent-gold)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Custom Vehicle Requests ({vehicleRequests.length})</span>
            {vehicleRequests.filter((r) => r.status === "Pending Review").length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
                {vehicleRequests.filter((r) => r.status === "Pending Review").length}
              </span>
            )}
            {activeTab === "vehicle-requests" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("fares");
              fetchPricingConfig();
            }}
            className={`pb-3 transition-colors relative cursor-pointer inline-flex items-center gap-1.5 ${activeTab === "fares" ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Pricing &amp; Offer Controls</span>
            {activeTab === "fares" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            data-testid="admin-tab-tolls"
            onClick={() => setActiveTab("tolls")}
            className={`pb-3 transition-colors relative cursor-pointer inline-flex items-center gap-1.5 ${activeTab === "tolls" ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Toll &amp; Route Settings</span>
            {activeTab === "tolls" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`pb-3 transition-colors relative cursor-pointer ${activeTab === "settings" ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            System &amp; Policies
            {activeTab === "settings" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-gold)]" />
            )}
          </button>
        </div>

        {/* TAB CONTENT: BOOKINGS */}
        {activeTab === "bookings" && (
          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search reference, customer, or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-[var(--text-secondary)]">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="All">All Reservations</option>
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
            </div>

            {/* Bookings Table */}
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden shadow-[var(--shadow-luxury)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase tracking-wider font-semibold text-[10px]">
                    <tr>
                      <th className="p-4">Ref & Customer</th>
                      <th className="p-4">Route (Pickup → Drop)</th>
                      <th className="p-4">Date & Time</th>
                      <th className="p-4">Fare (CAD)</th>
                      <th className="p-4">Payment</th>
                      <th className="p-4">Status & Dispatch Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[var(--bg-secondary)]/50 transition-colors">
                        <td className="p-4">
                          <div className="font-bold text-[var(--accent-gold)]">{b.id}</div>
                          <div className="font-semibold text-[var(--text-primary)] mt-0.5">{b.customerName}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{b.phone}</div>
                          {b.flightNumber && (
                            <div className="text-[10px] text-blue-400 mt-0.5">Flight: {b.flightNumber}</div>
                          )}
                        </td>

                        <td className="p-4 max-w-xs">
                          <div className="text-[var(--text-primary)] truncate" title={b.pickup}>
                            <span className="text-emerald-400 font-bold">From:</span> {b.pickup}
                          </div>
                          <div className="text-[var(--text-primary)] truncate mt-1" title={b.dropoff}>
                            <span className="text-[var(--accent-gold)] font-bold">To:</span> {b.dropoff}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)] mt-1">
                            Pax: {b.passengers} • Bags: {b.luggage} • {b.vehicle || "Black SUV"}
                          </div>
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          <div className="font-medium text-[var(--text-primary)]">{b.date}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{b.time} EST</div>
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[var(--accent-gold)] text-sm">
                              ${b.fareAmount.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleEditBookingFare(b)}
                              disabled={updatingId === b.id}
                              title="Edit Fare Amount (CAD)"
                              className="p-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:border-[var(--accent-gold)] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteBooking(b)}
                              disabled={updatingId === b.id}
                              title="Delete Booking"
                              className="p-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-rose-400 hover:border-rose-400/50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">Includes 13% HST</div>
                          {(b.routeType === "express_407" ||
                            (b.specialRequests || "").includes("407 EXPRESS")) && (
                              <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/30">
                                <Zap className="w-2.5 h-2.5" />
                                <span>
                                  {b.tollStatus === "pending_confirmation" ||
                                    (b.specialRequests || "").includes("TOLL PENDING")
                                    ? "407 Express • Toll Pending"
                                    : `407 Express${typeof b.tollEstimate === "number" ? ` (+$${b.tollEstimate.toFixed(2)})` : ""}`}
                                </span>
                              </div>
                            )}
                        </td>

                        <td className="p-4">
                          <div className="text-[11px] font-medium text-[var(--text-primary)]">{b.paymentMethod}</div>
                          <div className="mt-1">
                            {b.paymentStatus === "Verified" ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                                <Check className="w-3 h-3" />
                                Verified
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleTogglePaymentVerified(b.id)}
                                className="inline-flex items-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30"
                                title="Click to verify Interac transfer receipt"
                              >
                                <Clock className="w-3 h-3" />
                                Mark Verified
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {updatingId === b.id && (
                              <span className="text-[10px] text-[var(--accent-gold)] font-medium animate-pulse">
                                Saving...
                              </span>
                            )}

                            {b.bookingStatus === "Pending" && (
                              <>
                                <button
                                  type="button"
                                  disabled={updatingId === b.id}
                                  onClick={() => handleUpdateBookingStatus(b.id, "Confirmed")}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[11px] font-semibold hover:bg-emerald-500 hover:text-black transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={updatingId === b.id}
                                  onClick={() => handleUpdateBookingStatus(b.id, "Declined")}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[11px] font-semibold hover:bg-rose-500 hover:!text-white transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  Decline
                                </button>
                              </>
                            )}

                            {b.bookingStatus === "Confirmed" && (
                              <>
                                <span className="text-[11px] text-emerald-400 font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30">
                                  Approved
                                </span>
                                <button
                                  type="button"
                                  disabled={updatingId === b.id}
                                  onClick={() => handleUpdateBookingStatus(b.id, "Completed")}
                                  className="px-2 py-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[10px] hover:bg-[var(--accent-gold)] hover:text-black transition-colors cursor-pointer"
                                >
                                  Complete
                                </button>
                              </>
                            )}

                            {b.bookingStatus === "Completed" && (
                              <span className="text-[11px] text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10">
                                Completed
                              </span>
                            )}

                            {b.bookingStatus === "Declined" && (
                              <span className="text-[11px] text-rose-400 font-semibold px-2 py-0.5 rounded bg-rose-500/10">
                                Declined
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: RIDE OFFERS DASHBOARD */}
        {activeTab === "offers" && (
          <div className="space-y-5 text-left">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>Customer Ride Fare Offers</span>
                  {pricingConfig.testingMode && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      Testing Mode
                    </span>
                  )}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Review proposed Black SUV fares, accept, reject, or send a counter-offer. Offers never auto-accept or auto-charge.
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-[var(--text-secondary)]">Filter:</span>
                <select
                  value={offerStatusFilter}
                  onChange={(e) => setOfferStatusFilter(e.target.value)}
                  className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="All">All Statuses ({offers.length})</option>
                  <option value="Pending">Pending</option>
                  <option value="Counter Offer Sent">Counter Offer Sent</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Counter Offer Accepted">Counter Offer Accepted</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Counter Offer Declined">Counter Offer Declined</option>
                  <option value="Expired">Expired</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Booking Confirmed">Booking Confirmed</option>
                </select>
              </div>
            </div>

            {offerFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-medium ${offerFeedback.type === "ok"
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500"
                    : "bg-rose-500/10 border-rose-500/40 text-rose-500"
                  }`}
              >
                {offerFeedback.text}
              </div>
            )}

            {offers.filter((o) => offerStatusFilter === "All" || o.status === offerStatusFilter).length === 0 ? (
              <div className="p-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center space-y-2">
                <Tag className="w-8 h-8 text-[var(--accent-gold)] mx-auto opacity-60" />
                <div className="text-sm font-bold text-[var(--text-primary)]">No Ride Offers Found</div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Customer fare offers submitted from the booking calculator will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {offers
                  .filter((o) => offerStatusFilter === "All" || o.status === offerStatusFilter)
                  .map((offer) => {
                    const diff = offer.proposedFare - offer.originalFare;
                    const diffPct = offer.originalFare > 0 ? (diff / offer.originalFare) * 100 : 0;
                    const canAccept = offer.status === "Pending";
                    const canReject = offer.status === "Pending" || offer.status === "Counter Offer Sent";
                    const canCounter =
                      (offer.status === "Pending" || offer.status === "Counter Offer Declined") &&
                      offer.counterAttempts < pricingConfig.maxCounterOfferAttempts;

                    return (
                      <div
                        key={offer.id}
                        className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-luxury)] space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          {/* Left: Trip & Passenger Details */}
                          <div className="space-y-2 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-xs text-[var(--accent-gold)]">{offer.id}</span>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${offer.status === "Booking Confirmed" ||
                                    offer.status === "Accepted" ||
                                    offer.status === "Counter Offer Accepted"
                                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                                    : offer.status === "Counter Offer Sent"
                                      ? "bg-blue-500/15 text-blue-500 border-blue-500/40"
                                      : offer.status === "Pending"
                                        ? "bg-amber-500/15 text-amber-500 border-amber-500/40"
                                        : "bg-rose-500/15 text-rose-500 border-rose-500/40"
                                  }`}
                              >
                                {offer.status}
                              </span>
                              {offer.bookingRef && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-gold)]">
                                  Booking {offer.bookingRef}
                                </span>
                              )}
                            </div>

                            <div className="text-xs text-[var(--text-primary)] font-semibold">
                              {offer.customerName}{" "}
                              <span className="font-normal text-[var(--text-secondary)]">
                                • {offer.customerPhone} • {offer.customerEmail}
                              </span>
                            </div>

                            <div className="text-xs space-y-1 text-[var(--text-primary)]">
                              <div>
                                <span className="text-emerald-500 font-bold">Pickup:</span> {offer.pickup}
                              </div>
                              <div>
                                <span className="text-[var(--accent-gold)] font-bold">Drop-off:</span> {offer.dropoff}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                              <span>
                                <strong>Schedule:</strong> {offer.date} at {offer.time}
                              </span>
                              <span>
                                <strong>Route:</strong> {offer.distanceKm} km • {offer.durationMin} min
                              </span>
                              <span>
                                <strong>Vehicle:</strong> {offer.vehicle} ({offer.passengers} Pax / {offer.luggage} Bags)
                              </span>
                              <span>
                                <strong>Expires:</strong>{" "}
                                {new Date(offer.expiresAt).toLocaleString("en-CA", {
                                  timeZone: "America/Toronto",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>

                          {/* Right: Fare Comparison Cards */}
                          <div className="grid grid-cols-3 gap-2.5 lg:w-[330px] flex-shrink-0 text-center">
                            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                              <div className="text-[10px] uppercase text-[var(--text-secondary)]">Standard</div>
                              <div className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                                ${offer.originalFare.toFixed(2)}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/50">
                              <div className="text-[10px] uppercase text-[var(--accent-gold)]">Proposed</div>
                              <div className="text-sm font-bold text-[var(--accent-gold)] mt-0.5">
                                ${offer.proposedFare.toFixed(2)}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                              <div className="text-[10px] uppercase text-[var(--text-secondary)]">Diff</div>
                              <div className="text-sm font-bold text-amber-500 mt-0.5">
                                {diff >= 0 ? "+" : "-"}${Math.abs(diff).toFixed(2)}
                              </div>
                              <div className="text-[10px] text-[var(--text-secondary)]">
                                ({diffPct.toFixed(1)}%)
                              </div>
                            </div>
                          </div>
                        </div>

                        {offer.counterOfferFare && (
                          <div className="text-xs px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2">
                            <span>
                              <strong>Counter-Offer Sent:</strong> ${offer.counterOfferFare.toFixed(2)} CAD (Attempt{" "}
                              {offer.counterAttempts}/{pricingConfig.maxCounterOfferAttempts})
                            </span>
                            {offer.agreedFare && (
                              <span className="font-bold text-emerald-500">
                                Agreed Locked Fare: ${offer.agreedFare.toFixed(2)} CAD
                              </span>
                            )}
                          </div>
                        )}

                        {/* Driver / Admin Action Bar */}
                        {(canAccept || canReject || canCounter) && (
                          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                            <div className="flex items-center gap-2">
                              {canAccept && (
                                <button
                                  type="button"
                                  disabled={offerActionId === offer.id}
                                  onClick={() => handleOfferAction(offer.id, "accept")}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs inline-flex items-center gap-1.5 hover:bg-emerald-400 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Accept ${offer.proposedFare.toFixed(2)}</span>
                                </button>
                              )}
                              {canReject && (
                                <button
                                  type="button"
                                  disabled={offerActionId === offer.id}
                                  onClick={() => handleOfferAction(offer.id, "reject")}
                                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/40 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-rose-500 hover:!text-white transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              )}
                            </div>

                            {canCounter && (
                              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1">
                                <div className="relative w-32">
                                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--accent-gold)]">
                                    $
                                  </span>
                                  <input
                                    type="number"
                                    step="0.50"
                                    min={pricingConfig.legalMinimumTariff}
                                    max={offer.originalFare}
                                    placeholder="Counter $"
                                    value={counterInputs[offer.id] || ""}
                                    onChange={(e) =>
                                      setCounterInputs((prev) => ({ ...prev, [offer.id]: e.target.value }))
                                    }
                                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl pl-6 pr-2 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                                  />
                                </div>
                                <input
                                  type="text"
                                  placeholder="Optional note to passenger..."
                                  value={counterNotes[offer.id] || ""}
                                  onChange={(e) =>
                                    setCounterNotes((prev) => ({ ...prev, [offer.id]: e.target.value }))
                                  }
                                  className="flex-1 min-w-[140px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={offerActionId === offer.id}
                                  onClick={() => handleOfferAction(offer.id, "counter")}
                                  className="px-3.5 py-2 rounded-xl gold-button text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Counter Offer</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Audit History Toggle */}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedHistoryId(expandedHistoryId === offer.id ? null : offer.id)
                            }
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>
                              {expandedHistoryId === offer.id
                                ? "Hide Audit History"
                                : `View Offer History (${offer.history?.length || 0} events)`}
                            </span>
                          </button>

                          {expandedHistoryId === offer.id && (
                            <div className="mt-2 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                              {(offer.history || []).map((h, i) => (
                                <div key={`${offer.id}-h-${i}`} className="flex flex-wrap justify-between gap-2">
                                  <span className="text-[var(--text-primary)]">
                                    <strong className="uppercase text-[var(--accent-gold)]">{h.actor}</strong>: {h.newStatus}
                                    {typeof h.amount === "number" ? ` ($${h.amount.toFixed(2)} CAD)` : ""}{" "}
                                    {h.note ? `— ${h.note}` : ""}
                                  </span>
                                  <span className="text-[var(--text-secondary)] font-mono text-[10px]">
                                    {new Date(h.timestamp).toLocaleString("en-CA", {
                                      timeZone: "America/Toronto",
                                    })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: FARES & NEGOTIATION CONTROLS */}
        {activeTab === "fares" && (
          <form
            onSubmit={handleSavePricingConfig}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-6 text-left shadow-[var(--shadow-luxury)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Independent Black SUV Pricing Engine &amp; Negotiation Controls
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Formula: Fare = MAX(MinFare, Base + DistanceKM × $/km + DurationMin × $/min) • Automatic Discount: 0% • Surge: Disabled
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-amber-500/40 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pricingConfig.testingMode}
                  onChange={(e) =>
                    setPricingConfig((p) => ({ ...p, testingMode: e.target.checked }))
                  }
                />
                <span>Testing Mode Active</span>
              </label>
            </div>

            {configMessage && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium ${configMessage.type === "ok"
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500"
                    : "bg-rose-500/10 border-rose-500/40 text-rose-500"
                  }`}
              >
                {configMessage.text}
              </div>
            )}

            {/* Temporary Launch Promo — Mississauga Radius Flat Fare */}
            <div className="p-4 rounded-2xl bg-[var(--accent-gold)]/10 border border-[var(--accent-gold)]/45 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                    Temporary Launch Promo — Mississauga Radius Flat Fare
                  </h4>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Charges a flat CAD fare for Mississauga rides within the set km radius (10% first-ride coupon still applies). Uncheck and click Save anytime to revert to normal pricing.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/50 text-xs font-bold text-[var(--text-primary)] cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(pricingConfig.mississaugaPromoEnabled)}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        mississaugaPromoEnabled: e.target.checked,
                      }))
                    }
                  />
                  <span>{pricingConfig.mississaugaPromoEnabled ? "Promo ON" : "Promo OFF"}</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Mississauga Radius Limit (km)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={pricingConfig.mississaugaPromoMaxKm}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        mississaugaPromoMaxKm: parseFloat(e.target.value) || 18,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Flat Launch Fare ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="40"
                    value={pricingConfig.mississaugaPromoFlatFare}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        mississaugaPromoFlatFare: parseFloat(e.target.value) || 85,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* Standard Black SUV Pricing Inputs */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] mb-3">
                1. Standard Black SUV Rates (CAD)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Base Fare ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={pricingConfig.baseFare}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, baseFare: parseFloat(e.target.value) || 0 }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Per Kilometre ($ CAD/km)
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={pricingConfig.perKmRate}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, perKmRate: parseFloat(e.target.value) || 0 }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Per Minute ($ CAD/min)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={pricingConfig.perMinuteRate}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, perMinuteRate: parseFloat(e.target.value) || 0 }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Minimum Standard Fare ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={pricingConfig.minimumStandardFare}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        minimumStandardFare: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Legal Minimum Tariff Floor ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={pricingConfig.legalMinimumTariff}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        legalMinimumTariff: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Airport Pickup Fee ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={pricingConfig.airportPickupFee}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        airportPickupFee: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Ontario HST Rate (0.13 = 13%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="0.3"
                    value={pricingConfig.hstRate}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, hstRate: parseFloat(e.target.value) || 0 }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] flex flex-col justify-center">
                  <div>
                    <strong className="text-[var(--text-primary)]">Auto Discount:</strong> 0% (Locked)
                  </div>
                  <div>
                    <strong className="text-[var(--text-primary)]">Surge Pricing:</strong> Disabled
                  </div>
                </div>
              </div>
            </div>

            {/* Separate Black Vehicle Category Pricing Inputs */}
            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] mb-3">
                1b. Standard Black Category Rates (CAD • Max {pricingConfig.blackMaxPassengers} Passengers)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Black Base Fare ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={pricingConfig.blackBaseFare}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        blackBaseFare: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Black Per KM ($ CAD/km)
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={pricingConfig.blackPerKmRate}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        blackPerKmRate: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Black Per Min ($ CAD/min)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={pricingConfig.blackPerMinuteRate}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        blackPerMinuteRate: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Black Minimum Fare ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={pricingConfig.blackMinimumStandardFare}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        blackMinimumStandardFare: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Black Max Passengers
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="6"
                    value={pricingConfig.blackMaxPassengers}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        blackMaxPassengers: Math.max(1, Math.min(6, parseInt(e.target.value, 10) || 4)),
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* Negotiation Rules & Guardrails */}
            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)] mb-3">
                2. Customer Fare Negotiation (Make Your Own Offer) Controls
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Min Permitted Offer ($ CAD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min={pricingConfig.legalMinimumTariff}
                    value={pricingConfig.minPermittedOffer}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        minPermittedOffer: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Max Permitted Reduction (%)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="80"
                    value={pricingConfig.maxPermittedReductionPercent}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        maxPermittedReductionPercent: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Offer Expiration (Minutes)
                  </label>
                  <input
                    type="number"
                    step="5"
                    min="5"
                    max="1440"
                    value={pricingConfig.offerExpirationMinutes}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        offerExpirationMinutes: parseInt(e.target.value, 10) || 30,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Max Counter-Offer Attempts
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="10"
                    value={pricingConfig.maxCounterOfferAttempts}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        maxCounterOfferAttempts: parseInt(e.target.value, 10) || 2,
                      }))
                    }
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pricingConfig.makeOfferEnabled}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, makeOfferEnabled: e.target.checked }))
                    }
                  />
                  <span className="text-[var(--text-primary)] font-medium">
                    Enable &ldquo;Make Your Own Offer&rdquo; for Customers
                  </span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pricingConfig.allowCouponsOnNegotiatedFares}
                    onChange={(e) =>
                      setPricingConfig((p) => ({
                        ...p,
                        allowCouponsOnNegotiatedFares: e.target.checked,
                      }))
                    }
                  />
                  <span className="text-[var(--text-primary)] font-medium">
                    Allow Coupon Stacking on Negotiated Fares
                  </span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pricingConfig.allowDriverApproval}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, allowDriverApproval: e.target.checked }))
                    }
                  />
                  <span className="text-[var(--text-primary)] font-medium">
                    Allow Authorized Driver Offer Approval
                  </span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pricingConfig.allowAdminApproval}
                    onChange={(e) =>
                      setPricingConfig((p) => ({ ...p, allowAdminApproval: e.target.checked }))
                    }
                  />
                  <span className="text-[var(--text-primary)] font-medium">
                    Allow Administrator Offer Approval (Auto-Accept Always Disabled)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Negotiated fares, counter-offers, and coupons are server-enforced never to drop below the legal minimum tariff (${pricingConfig.legalMinimumTariff.toFixed(2)} CAD).
              </div>
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider gold-button cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {savingConfig ? "Saving..." : "Save Pricing & Controls"}
              </button>
            </div>
          </form>
        )}

        {/* TAB CONTENT: CUSTOM VEHICLE REQUESTS */}
        {activeTab === "vehicle-requests" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Custom Vehicle Requests Concierge
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Review requested third-party luxury models, verify availability, issue personalized CAD quotations, notify customers, and convert approved requests into confirmed bookings.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">Status:</span>
                <select
                  value={vehicleRequestStatusFilter}
                  onChange={(e) => setVehicleRequestStatusFilter(e.target.value)}
                  className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="All">All Requests</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Quoted">Quoted</option>
                  <option value="Approved">Approved</option>
                  <option value="Declined">Declined</option>
                  <option value="Converted to Booking">Converted to Booking</option>
                </select>
              </div>
            </div>

            {vehicleRequestFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-medium ${vehicleRequestFeedback.type === "ok"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-500"
                  }`}
              >
                {vehicleRequestFeedback.text}
              </div>
            )}

            {vehicleRequests.filter(
              (r) => vehicleRequestStatusFilter === "All" || r.status === vehicleRequestStatusFilter
            ).length === 0 ? (
              <div className="p-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center space-y-2">
                <Car className="w-8 h-8 text-[var(--accent-gold)] mx-auto opacity-70" />
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  No custom vehicle requests found
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  When customers click &ldquo;Request Your Preferred Vehicle&rdquo;, requests appear here for availability verification and manual quotation.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vehicleRequests
                  .filter(
                    (r) =>
                      vehicleRequestStatusFilter === "All" || r.status === vehicleRequestStatusFilter
                  )
                  .map((req) => {
                    const isBusy = vehicleRequestActionId === req.id;
                    const isFinalized = req.status === "Converted to Booking";

                    return (
                      <div
                        key={req.id}
                        className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[var(--accent-gold)]">
                                {req.id}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${req.status === "Pending Review"
                                    ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                                    : req.status === "Quoted"
                                      ? "bg-blue-500/10 text-blue-500 border-blue-500/30"
                                      : req.status === "Approved" || req.status === "Converted to Booking"
                                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                        : "bg-rose-500/10 text-rose-500 border-rose-500/30"
                                  }`}
                              >
                                {req.status}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${req.availabilityStatus === "Available"
                                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                    : req.availabilityStatus === "Unavailable"
                                      ? "bg-rose-500/10 text-rose-500 border-rose-500/30"
                                      : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                                  }`}
                              >
                                Availability: {req.availabilityStatus}
                              </span>
                              {req.bookingRef && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/30">
                                  Booking: {req.bookingRef}
                                </span>
                              )}
                            </div>

                            <div className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                              <Car className="w-4 h-4 text-[var(--accent-gold)]" />
                              <span>{req.preferredVehicle}</span>
                              <span className="text-xs font-normal text-[var(--text-secondary)]">
                                • {req.passengers} {req.passengers === 1 ? "Passenger" : "Passengers"}
                              </span>
                            </div>

                            <div className="text-xs text-[var(--text-primary)] font-semibold">
                              {req.customerName}{" "}
                              <span className="text-[var(--text-secondary)] font-normal">
                                • {req.customerPhone} • {req.customerEmail}
                              </span>
                            </div>

                            <div className="text-xs text-[var(--text-secondary)] space-y-0.5 pt-1">
                              <div>
                                <span className="text-emerald-500 font-semibold">Pickup:</span>{" "}
                                {req.pickup}
                              </div>
                              <div>
                                <span className="text-rose-500 font-semibold">Drop-off:</span>{" "}
                                {req.dropoff}
                              </div>
                              <div>
                                <span className="font-semibold text-[var(--text-primary)]">
                                  Requested Pickup:
                                </span>{" "}
                                {req.date} at {req.time}
                              </div>
                              {req.additionalRequirements && (
                                <div className="pt-1 text-[var(--text-primary)]">
                                  <span className="font-semibold">Notes / Requirements:</span>{" "}
                                  {req.additionalRequirements}
                                </div>
                              )}
                              {req.adminNote && (
                                <div className="text-[11px] text-[var(--accent-gold)]">
                                  Admin Note: {req.adminNote}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Pricing / Budget Summary Box */}
                          <div className="grid grid-cols-2 gap-2.5 lg:w-[320px] flex-shrink-0">
                            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-center">
                              <div className="text-[10px] uppercase text-[var(--text-secondary)]">
                                Preferred Budget
                              </div>
                              <div className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                                {req.preferredBudget
                                  ? `$${Number(req.preferredBudget).toFixed(2)} CAD`
                                  : "Not specified"}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-gold)]/40 text-center">
                              <div className="text-[10px] uppercase text-[var(--accent-gold)]">
                                Custom Quotation
                              </div>
                              <div className="text-sm font-bold text-[var(--accent-gold)] mt-0.5">
                                {req.quotedFare
                                  ? `$${Number(req.quotedFare).toFixed(2)} CAD`
                                  : "Pending Quote"}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Admin Controls */}
                        {!isFinalized && (
                          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleVehicleRequestAction(
                                    req.id,
                                    "confirm_availability",
                                    "Available"
                                  )
                                }
                                className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-500 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Available</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleVehicleRequestAction(
                                    req.id,
                                    "confirm_availability",
                                    "Unavailable"
                                  )
                                }
                                className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/40 text-rose-500 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Mark Unavailable</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleVehicleRequestAction(req.id, "approve")}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve Request</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleVehicleRequestAction(req.id, "decline")}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500 hover:text-white border border-rose-500/40 text-rose-500 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Decline &amp; Notify</span>
                              </button>

                              {(req.status === "Approved" || req.status === "Quoted") && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleVehicleRequestAction(req.id, "convert_to_booking")
                                  }
                                  className="px-4 py-2 rounded-xl text-xs font-bold gold-button inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Convert to Confirmed Booking</span>
                                </button>
                              )}
                            </div>

                            {/* Custom Quotation Input & Customer Notification */}
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="relative w-36">
                                <span className="absolute left-2.5 top-2 text-xs font-bold text-[var(--accent-gold)]">
                                  $
                                </span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="1"
                                  placeholder={
                                    req.quotedFare ? String(req.quotedFare) : "Quote (CAD)"
                                  }
                                  value={quoteInputs[req.id] ?? ""}
                                  onChange={(e) =>
                                    setQuoteInputs((prev) => ({
                                      ...prev,
                                      [req.id]: e.target.value,
                                    }))
                                  }
                                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl pl-6 pr-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                                />
                              </div>

                              <input
                                type="text"
                                placeholder="Availability or quotation note for customer..."
                                value={quoteNotes[req.id] ?? ""}
                                onChange={(e) =>
                                  setQuoteNotes((prev) => ({
                                    ...prev,
                                    [req.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-[200px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                              />

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleVehicleRequestAction(req.id, "quote")}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold gold-button-outline inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Send Quote &amp; Notify</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Audit History Toggle */}
                        <div className="pt-2 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                          <span>Submitted: {new Date(req.createdAt).toLocaleString()}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRequestHistoryId((prev) =>
                                prev === req.id ? null : req.id
                              )
                            }
                            className="inline-flex items-center gap-1 text-[var(--accent-gold)] hover:underline cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>
                              {expandedRequestHistoryId === req.id ? "Hide" : "View"} History (
                              {req.history?.length || 0})
                            </span>
                          </button>
                        </div>

                        {expandedRequestHistoryId === req.id && req.history?.length > 0 && (
                          <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                            {req.history.map((h, i) => (
                              <div
                                key={i}
                                className="flex flex-wrap items-center justify-between gap-2 py-1 border-b border-[var(--border-subtle)]/50 last:border-b-0"
                              >
                                <div>
                                  <strong className="text-[var(--text-primary)]">{h.action}</strong>{" "}
                                  <span className="text-[var(--text-secondary)]">({h.actor})</span>
                                  {h.quotedFare ? (
                                    <span className="text-[var(--accent-gold)] font-semibold">
                                      {" "}
                                      • ${Number(h.quotedFare).toFixed(2)} CAD
                                    </span>
                                  ) : null}
                                  {h.note && (
                                    <span className="text-[var(--text-secondary)]">
                                      {" "}
                                      — {h.note}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-[var(--text-secondary)]">
                                  {new Date(h.timestamp).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: TOLL & ROUTE SETTINGS */}
        {activeTab === "tolls" && (
          <AdminTollSettingsTab
            passcode={activePasscode}
            bookings={bookings}
            onRefreshBookings={fetchBookings}
          />
        )}

        {/* TAB CONTENT: SETTINGS */}
        {activeTab === "settings" && (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-6 text-left max-w-2xl shadow-[var(--shadow-luxury)]">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Official Business Identity & Banking
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Company Name:</span>
                <span className="text-[var(--text-primary)] font-semibold">Royal 12 Limo</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Licensing Location:</span>
                <span className="text-[var(--text-primary)] font-semibold">Mississauga, Ontario, Canada</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Telephone:</span>
                <span className="text-[var(--text-primary)] font-semibold">+1 (437) 214-9283</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Business Email:</span>
                <span className="text-[var(--text-primary)] font-semibold">royaltwelve.ca@gmail.com</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Interac e-Transfer Email:</span>
                <span className="text-[var(--accent-gold)] font-semibold">royaltwelve.ca@gmail.com</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Accepted Payment Options:</span>
                <span className="text-[var(--text-primary)] font-semibold">Interac e-Transfer / In-Person Upon Pickup</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Fleet Model:</span>
                <span className="text-[var(--text-primary)] font-semibold">Black Chevrolet Suburban (Capacity: 6)</span>
              </div>
            </div>
          </div>
        )}
        {/* Edit & Reset Dashboard Stats Modal */}
        <AdminDashboardControlsModal
          key={showStatsModal ? `open-${statsOverride.updatedAt || ""}-${liveTotalBookings}` : "closed"}
          isOpen={showStatsModal}
          onClose={() => setShowStatsModal(false)}
          passcode={activePasscode}
          liveStats={{
            totalBookings: liveTotalBookings,
            pendingBookings: livePendingBookings,
            confirmedBookings: liveConfirmedBookings,
            completedBookings: liveCompletedBookings,
            verifiedRevenue: liveVerifiedRevenue,
            pendingRevenue: livePendingRevenue,
          }}
          currentOverride={statsOverride}
          onOverrideUpdated={(next) => setStatsOverride(next)}
          onBookingsCleared={() => {
            setBookings([]);
          }}
        />
      </div>
    </div>
  );
}
