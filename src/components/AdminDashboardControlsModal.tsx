"use client";

import { useState } from "react";
import { RotateCcw, Pencil, X, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";

export interface DashboardStatsSnapshot {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  verifiedRevenue: number;
  pendingRevenue: number;
}

export interface AdminStatsOverrideState extends DashboardStatsSnapshot {
  enabled: boolean;
  updatedAt?: string;
}

interface AdminDashboardControlsModalProps {
  isOpen: boolean;
  onClose: () => void;
  passcode: string;
  liveStats: DashboardStatsSnapshot;
  currentOverride: AdminStatsOverrideState;
  onOverrideUpdated: (next: AdminStatsOverrideState) => void;
  onBookingsCleared: () => void;
}

export default function AdminDashboardControlsModal({
  isOpen,
  onClose,
  passcode,
  liveStats,
  currentOverride,
  onOverrideUpdated,
  onBookingsCleared,
}: AdminDashboardControlsModalProps) {
  const initialValues = currentOverride.enabled ? currentOverride : liveStats;
  const [totalBookings, setTotalBookings] = useState(String(initialValues.totalBookings));
  const [pendingBookings, setPendingBookings] = useState(String(initialValues.pendingBookings));
  const [confirmedBookings, setConfirmedBookings] = useState(String(initialValues.confirmedBookings));
  const [completedBookings, setCompletedBookings] = useState(String(initialValues.completedBookings));
  const [verifiedRevenue, setVerifiedRevenue] = useState(String(initialValues.verifiedRevenue));
  const [pendingRevenue, setPendingRevenue] = useState(String(initialValues.pendingRevenue));

  const [clearConfirmText, setClearConfirmText] = useState("");
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (!isOpen) return null;

  const callStatsApi = async (payload: Record<string, unknown>) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin-stats/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "err", text: data.error || "Could not update dashboard stats." });
        return null;
      }
      onOverrideUpdated(data.override as AdminStatsOverrideState);
      setFeedback({ type: "ok", text: data.message || "Dashboard stats updated." });
      return data.override as AdminStatsOverrideState;
    } catch {
      setFeedback({ type: "err", text: "Network error saving dashboard stats." });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleResetToZero = async () => {
    const saved = await callStatsApi({ mode: "reset_zero" });
    if (saved) {
      setTotalBookings("0");
      setPendingBookings("0");
      setConfirmedBookings("0");
      setCompletedBookings("0");
      setVerifiedRevenue("0");
      setPendingRevenue("0");
    }
  };

  const handleSaveCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    await callStatsApi({
      mode: "custom",
      totalBookings: Number(totalBookings) || 0,
      pendingBookings: Number(pendingBookings) || 0,
      confirmedBookings: Number(confirmedBookings) || 0,
      completedBookings: Number(completedBookings) || 0,
      verifiedRevenue: Number(verifiedRevenue) || 0,
      pendingRevenue: Number(pendingRevenue) || 0,
    });
  };

  const handleSwitchAuto = async () => {
    const saved = await callStatsApi({ mode: "auto" });
    if (saved) {
      setTotalBookings(String(liveStats.totalBookings));
      setPendingBookings(String(liveStats.pendingBookings));
      setConfirmedBookings(String(liveStats.confirmedBookings));
      setCompletedBookings(String(liveStats.completedBookings));
      setVerifiedRevenue(String(liveStats.verifiedRevenue));
      setPendingRevenue(String(liveStats.pendingRevenue));
    }
  };

  const handleClearAllBookings = async () => {
    if (clearConfirmText.trim().toUpperCase() !== "RESET") {
      setFeedback({ type: "err", text: "Type RESET in the confirmation box to delete all bookings." });
      return;
    }
    setClearing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bookings/", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({ clearAll: true, confirmText: "RESET" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "err", text: data.error || "Could not clear bookings." });
        return;
      }
      // Also switch back to clean auto mode (which is now $0 with 0 bookings)
      await callStatsApi({ mode: "auto" });
      setClearConfirmText("");
      setTotalBookings("0");
      setPendingBookings("0");
      setConfirmedBookings("0");
      setCompletedBookings("0");
      setVerifiedRevenue("0");
      setPendingRevenue("0");
      onBookingsCleared();
      setFeedback({ type: "ok", text: "All test bookings deleted. Dashboard is now fresh at $0 CAD!" });
    } catch {
      setFeedback({ type: "err", text: "Network error clearing bookings." });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/50 p-6 shadow-2xl text-left space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-gold)]">
              Admin Dashboard Controls
            </span>
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2 mt-0.5">
              <Pencil className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>Edit or Reset Dashboard Stats &amp; Revenue</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === "ok"
                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/35 text-rose-400"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Quick Actions: Reset to $0 vs Auto-Calculate */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleResetToZero()}
            className="py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-500/15 border border-amber-500/45 text-amber-400 hover:bg-amber-500 hover:text-black flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Stats &amp; Revenue to $0</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSwitchAuto()}
            className="py-2.5 px-4 rounded-xl text-xs font-bold bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>Auto-Calculate from Live Bookings</span>
          </button>
        </div>

        {/* Manual Edit Form for All 6 Stat Cards */}
        <form onSubmit={handleSaveCustom} className="space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Manually Edit Dashboard Counters &amp; CAD Amounts
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                Total Bookings
              </label>
              <input
                type="number"
                min="0"
                value={totalBookings}
                onChange={(e) => setTotalBookings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-amber-500 mb-1">
                Pending Review
              </label>
              <input
                type="number"
                min="0"
                value={pendingBookings}
                onChange={(e) => setPendingBookings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-blue-400 mb-1">
                Confirmed
              </label>
              <input
                type="number"
                min="0"
                value={confirmedBookings}
                onChange={(e) => setConfirmedBookings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-emerald-400 mb-1">
                Completed
              </label>
              <input
                type="number"
                min="0"
                value={completedBookings}
                onChange={(e) => setCompletedBookings(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-[var(--accent-gold)] mb-1">
                Verified Revenue (CAD $)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={verifiedRevenue}
                onChange={(e) => setVerifiedRevenue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-purple-400 mb-1">
                Pending Interac (CAD $)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={pendingRevenue}
                onChange={(e) => setPendingRevenue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] text-[var(--text-primary)] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider gold-button cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Custom Dashboard Stats"}
          </button>
        </form>

        {/* Danger Zone: Permanently Delete All Test Bookings */}
        <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/30 space-y-2.5 text-xs">
          <div className="font-bold text-rose-400 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>Permanently Wipe All Bookings (Start Fresh at $0)</span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Deletes all test bookings from the database so the entire dashboard resets permanently to 0 bookings and $0 CAD. Type <strong>RESET</strong> below to confirm:
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder='Type "RESET" to confirm'
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-rose-500/35 text-xs text-[var(--text-primary)] focus:outline-none focus:border-rose-400"
            />
            <button
              type="button"
              disabled={clearing || clearConfirmText.trim().toUpperCase() !== "RESET"}
              onClick={() => void handleClearAllBookings()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {clearing ? "Clearing..." : "Wipe All Bookings"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
