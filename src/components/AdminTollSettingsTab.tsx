"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Zap,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Car,
  History,
  FileSpreadsheet,
  Sliders,
} from "lucide-react";
import type {
  TollProviderErrorLog,
  TollProviderId,
  TollReconciliationRecord,
  TollRouteSettings,
} from "@/lib/tollSettingsStore";
import type { Official407VehicleClass } from "@/lib/toll407Rates";

export interface AdminBookingForToll {
  id: string;
  customerName: string;
  email: string;
  pickup: string;
  dropoff: string;
  date: string;
  time: string;
  vehicle?: string;
  fareAmount: number;
  bookingStatus: string;
  paymentStatus: string;
  routeType?: string;
  tollEstimate?: number | null;
  tollStatus?: string;
  tollProvider?: string | null;
  tollRateVersion?: string | null;
  specialRequests?: string | null;
}

interface AdminTollSettingsTabProps {
  passcode: string;
  bookings: AdminBookingForToll[];
  onRefreshBookings: () => void;
}

const PROVIDER_LABELS: Record<TollProviderId, string> = {
  tollguru: "1. TollGuru API v2 (Exact Polyline)",
  google_routes: "2. Google Routes Verified Toll",
  official_407_table: "3. Official 407 ETR Rate Engine (2026 & 2027)",
  manual_admin: "4. Manual Admin Verification",
};

export default function AdminTollSettingsTab({
  passcode,
  bookings,
  onRefreshBookings,
}: AdminTollSettingsTabProps) {
  const [settings, setSettings] = useState<TollRouteSettings | null>(null);
  const [errorLogs, setErrorLogs] = useState<TollProviderErrorLog[]>([]);
  const [reconciliations, setReconciliations] = useState<TollReconciliationRecord[]>([]);
  const [usageStats, setUsageStats] = useState<
    Record<string, { count: number; errors: number; cacheHits: number; lastAt: string }>
  >({});
  const [credentialsStatus, setCredentialsStatus] = useState({
    nextPublicGoogleMaps: false,
    googleServerKey: false,
    tollGuruConfigured: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [auditReason, setAuditReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [selectedRateYear, setSelectedRateYear] = useState<number>(2026);

  // Manual toll verification inputs keyed by booking ref
  const [manualTollAmounts, setManualTollAmounts] = useState<Record<string, string>>({});
  const [manualTollReasons, setManualTollReasons] = useState<Record<string, string>>({});
  const [approvingBookingId, setApprovingBookingId] = useState<string | null>(null);

  // Reconciliation actual toll inputs keyed by booking ref
  const [actualTollInputs, setActualTollInputs] = useState<Record<string, string>>({});
  const [reconNotes, setReconNotes] = useState<Record<string, string>>({});
  const [savingReconId, setSavingReconId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/toll-settings/", {
        headers: { "x-admin-passcode": passcode },
      });
      const data = await res.json();
      if (data?.success && data.settings) {
        setSettings(data.settings as TollRouteSettings);
        setErrorLogs(Array.isArray(data.errorLogs) ? data.errorLogs : []);
        setReconciliations(Array.isArray(data.reconciliations) ? data.reconciliations : []);
        setUsageStats(data.usageStats || {});
        if (data.credentialsStatus) setCredentialsStatus(data.credentialsStatus);
      }
    } catch {
      setFeedback({ type: "err", text: "Could not load toll & route settings." });
    } finally {
      setLoading(false);
    }
  }, [passcode]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setFeedback(null);

    if (auditReason.trim().length < 3) {
      setFeedback({
        type: "err",
        text: "Please enter a brief audit reason (minimum 3 characters) before saving toll & route changes.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/toll-settings/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({
          action: "update_settings",
          reason: auditReason.trim(),
          auditAction: "Updated Toll & Route Settings",
          updates: {
            express407Enabled: settings.express407Enabled,
            minTimeSavingsMinutes: settings.minTimeSavingsMinutes,
            providerPriority: settings.providerPriority,
            allowGoogleRoutesTollFallback: settings.allowGoogleRoutesTollFallback,
            vehicleClassifications: settings.vehicleClassifications,
            annualRateTables: settings.annualRateTables,
          },
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setFeedback({ type: "err", text: data.error || "Failed to save toll settings." });
        return;
      }

      setSettings(data.settings as TollRouteSettings);
      setAuditReason("");
      setFeedback({ type: "ok", text: "Toll & Route settings saved and recorded in audit log." });
    } catch {
      setFeedback({ type: "err", text: "Network error saving toll & route settings." });
    } finally {
      setSaving(false);
    }
  };

  const handleApproveManualToll = async (bookingRef: string) => {
    setFeedback(null);
    const amount = parseFloat(manualTollAmounts[bookingRef] || "");
    const reason = (manualTollReasons[bookingRef] || "").trim();
    if (!Number.isFinite(amount) || amount < 0) {
      setFeedback({ type: "err", text: "Enter a valid verified toll amount in CAD." });
      return;
    }
    if (reason.length < 3) {
      setFeedback({
        type: "err",
        text: "An audit reason is required before sending a revised 407 Express quote.",
      });
      return;
    }

    setApprovingBookingId(bookingRef);
    try {
      const res = await fetch("/api/bookings/", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingRef,
          action: "approve_manual_toll",
          verifiedTollCad: amount,
          overrideReason: reason,
          passcode,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setFeedback({ type: "err", text: data.error || "Failed to approve manual toll." });
        return;
      }
      setFeedback({ type: "ok", text: data.message });
      onRefreshBookings();
      void loadData();
    } catch {
      setFeedback({ type: "err", text: "Network error approving manual toll." });
    } finally {
      setApprovingBookingId(null);
    }
  };

  const handleSaveReconciliation = async (rec: TollReconciliationRecord) => {
    const actualVal = parseFloat(actualTollInputs[rec.bookingId] ?? "");
    if (!Number.isFinite(actualVal) || actualVal < 0) {
      setFeedback({ type: "err", text: "Enter a valid actual billed 407 toll amount in CAD." });
      return;
    }

    setSavingReconId(rec.bookingId);
    try {
      const res = await fetch("/api/toll-settings/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({
          action: "reconcile_toll",
          bookingId: rec.bookingId,
          customerName: rec.customerName,
          routeSummary: rec.routeSummary,
          tripDate: rec.tripDate,
          estimatedTollCad: rec.estimatedTollCad,
          actualBilledTollCad: actualVal,
          provider: rec.provider,
          rateVersion: rec.rateVersion,
          notes: reconNotes[rec.bookingId] || rec.notes,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setFeedback({
          type: "ok",
          text: `Reconciliation saved for ${rec.bookingId} (Variance: $${Number(data.reconciliation?.varianceCad || 0).toFixed(2)} CAD).`,
        });
        void loadData();
      } else {
        setFeedback({ type: "err", text: data?.error || "Failed to save reconciliation." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error saving reconciliation." });
    } finally {
      setSavingReconId(null);
    }
  };

  if (loading || !settings) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)]">
        Loading Smart 407 Express Toll &amp; Route Settings...
      </div>
    );
  }

  const activeRateTable =
    settings.annualRateTables.find((t) => t.year === selectedRateYear) ||
    settings.annualRateTables[0];

  const pendingTollBookings = bookings.filter(
    (b) =>
      b.tollStatus === "pending_confirmation" ||
      b.bookingStatus === "Pending Toll Review" ||
      (b.specialRequests || "").includes("TOLL PENDING ADMIN CONFIRMATION")
  );

  const moveProvider = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= settings.providerPriority.length) return;
    const next = [...settings.providerPriority];
    [next[idx], next[target]] = [next[target], next[idx]];
    setSettings({ ...settings, providerPriority: next });
  };

  return (
    <div className="space-y-6 text-left" data-testid="admin-toll-settings-tab">
      {/* Header & Credential Health */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>Toll &amp; Route Settings — Smart Highway 407 ETR Engine</span>
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Configure Highway 407 ETR express routing, toll provider hierarchy, vehicle classifications, transponders, and official 2026/2027 rate schedules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`px-2.5 py-1 rounded-full border font-semibold ${
              credentialsStatus.googleServerKey
                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                : "bg-red-500/10 text-red-400 border-red-500/30"
            }`}
          >
            Google Routes/Places: {credentialsStatus.googleServerKey ? "Connected" : "Missing Key"}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full border font-semibold ${
              credentialsStatus.tollGuruConfigured
                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                : "bg-amber-500/10 text-amber-400 border-amber-500/30"
            }`}
          >
            TollGuru API: {credentialsStatus.tollGuruConfigured ? "Active" : "Not Configured (Using Official 407 Engine)"}
          </span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 text-[var(--accent-gold)]" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Editable Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Feature Toggle & Provider Hierarchy */}
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-4">
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-2">
              <Sliders className="w-4 h-4" />
              <span>407 Express Controls &amp; Provider Hierarchy</span>
            </h4>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer">
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Enable Highway 407 ETR Express Option
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Show optional 407 Express route when verified faster than standard route
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.express407Enabled}
                onChange={(e) =>
                  setSettings({ ...settings, express407Enabled: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent-gold)]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  Min Time Savings (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={settings.minTimeSavingsMinutes}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minTimeSavingsMinutes: Math.max(1, Number(e.target.value) || 3),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer self-end">
                <input
                  type="checkbox"
                  checked={settings.allowGoogleRoutesTollFallback}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      allowGoogleRoutesTollFallback: e.target.checked,
                    })
                  }
                  className="accent-[var(--accent-gold)]"
                />
                <span className="text-[11px] text-[var(--text-primary)]">
                  Allow verified Google Routes toll tier
                </span>
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Toll Provider Fallback Order (Single Verified Source — Never Summed)
              </div>
              {settings.providerPriority.map((pid, idx) => (
                <div
                  key={pid}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs"
                >
                  <span className="font-medium text-[var(--text-primary)]">
                    #{idx + 1} — {PROVIDER_LABELS[pid]}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveProvider(idx, -1)}
                      className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] disabled:opacity-30 cursor-pointer"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === settings.providerPriority.length - 1}
                      onClick={() => moveProvider(idx, 1)}
                      className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] disabled:opacity-30 cursor-pointer"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Vehicle Toll Classifications & Transponder Settings */}
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-4">
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-2">
              <Car className="w-4 h-4" />
              <span>Vehicle Toll Classification &amp; Transponders</span>
            </h4>

            {(["Black SUV", "Black"] as const).map((cat) => {
              const vc = settings.vehicleClassifications[cat];
              return (
                <div
                  key={cat}
                  className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--accent-gold)]">{cat}</span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vc.transponderInstalled}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            vehicleClassifications: {
                              ...settings.vehicleClassifications,
                              [cat]: { ...vc, transponderInstalled: e.target.checked },
                            },
                          })
                        }
                        className="accent-[var(--accent-gold)]"
                      />
                      <span>407 Transponder Installed</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="col-span-2">
                      <label className="text-[10px] text-[var(--text-secondary)] block">Make &amp; Model</label>
                      <input
                        type="text"
                        value={vc.makeModel}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            vehicleClassifications: {
                              ...settings.vehicleClassifications,
                              [cat]: { ...vc, makeModel: e.target.value },
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-secondary)] block">Length (m)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={vc.lengthMeters}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            vehicleClassifications: {
                              ...settings.vehicleClassifications,
                              [cat]: { ...vc, lengthMeters: Number(e.target.value) || 0 },
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--text-secondary)] block">407 Class</label>
                      <select
                        value={vc.official407Class}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            vehicleClassifications: {
                              ...settings.vehicleClassifications,
                              [cat]: {
                                ...vc,
                                official407Class: e.target.value as Official407VehicleClass,
                              },
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                      >
                        <option value="light">Light (&lt;5,000kg / &lt;6.09m)</option>
                        <option value="heavy_single">Heavy Single (2x)</option>
                        <option value="heavy_multiple">Heavy Multiple (3x)</option>
                        <option value="unknown">Unknown (Manual Review)</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    Height: {vc.heightMeters}m • Axles: {vc.axleCount} • Trailer: {vc.hasTrailer ? "Yes" : "No"} • TollGuru Type: <code>{vc.tollGuruVehicleType}</code>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Official Annual 2026 & 2027 Rate Tables */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Official 407 ETR Annual Rate Tables (2026 &amp; 2027)</span>
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Effective-dated schedules automatically selected by trip entry date in America/Toronto. Highway 407 East (east of Brock Rd) excluded per Ontario Reg. 76/25.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.annualRateTables.map((t) => (
                <button
                  key={t.year}
                  type="button"
                  onClick={() => setSelectedRateYear(t.year)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    selectedRateYear === t.year
                      ? "bg-[var(--accent-gold)] text-black"
                      : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {t.year} Official Rates
                </button>
              ))}
            </div>
          </div>

          {activeRateTable && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Effective Dates</span>
                  <strong className="text-[var(--text-primary)]">
                    {activeRateTable.effectiveStartDate} → {activeRateTable.effectiveEndDate}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Last Verified</span>
                  <input
                    type="date"
                    value={activeRateTable.lastVerifiedDate}
                    onChange={(e) => {
                      const nextTables = settings.annualRateTables.map((t) =>
                        t.year === activeRateTable.year
                          ? { ...t, lastVerifiedDate: e.target.value }
                          : t
                      );
                      setSettings({ ...settings, annualRateTables: nextTables });
                    }}
                    className="mt-0.5 px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Trip Toll Charge (CAD)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={activeRateTable.tripTollChargeCad}
                    onChange={(e) => {
                      const nextTables = settings.annualRateTables.map((t) =>
                        t.year === activeRateTable.year
                          ? { ...t, tripTollChargeCad: Number(e.target.value) || 0 }
                          : t
                      );
                      setSettings({ ...settings, annualRateTables: nextTables });
                    }}
                    className="mt-0.5 w-24 px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Camera Charge (No Transp.)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={activeRateTable.cameraChargeCad}
                    onChange={(e) => {
                      const nextTables = settings.annualRateTables.map((t) =>
                        t.year === activeRateTable.year
                          ? { ...t, cameraChargeCad: Number(e.target.value) || 0 }
                          : t
                      );
                      setSettings({ ...settings, annualRateTables: nextTables });
                    }}
                    className="mt-0.5 w-24 px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Official Source URL</span>
                  <a
                    href={activeRateTable.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[var(--accent-gold)] hover:underline text-[11px]"
                  >
                    <span>407etr.com ({activeRateTable.year})</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Compact 12-Zone Rate Preview Table (Eastbound & Westbound Weekday) */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--accent-gold)]">
                    <tr>
                      <th className="p-2">Direction / Band ({activeRateTable.year})</th>
                      {Array.from({ length: 12 }, (_, i) => (
                        <th key={i} className="p-2 text-right whitespace-nowrap">
                          Z{i + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/60">
                    {activeRateTable.eastboundWeekday.map((band) => (
                      <tr key={`eb-${band.label}`} className="hover:bg-[var(--bg-secondary)]/50">
                        <td className="p-2 font-medium text-[var(--text-primary)] whitespace-nowrap">
                          EB Wkdy • {band.label}
                        </td>
                        {band.zoneRatesCadPerKm.map((r, idx) => (
                          <td key={idx} className="p-2 text-right font-mono text-[var(--text-secondary)]">
                            {(r * 100).toFixed(2)}¢
                          </td>
                        ))}
                      </tr>
                    ))}
                    {activeRateTable.westboundWeekday.map((band) => (
                      <tr key={`wb-${band.label}`} className="hover:bg-[var(--bg-secondary)]/50">
                        <td className="p-2 font-medium text-[var(--text-primary)] whitespace-nowrap">
                          WB Wkdy • {band.label}
                        </td>
                        {band.zoneRatesCadPerKm.map((r, idx) => (
                          <td key={idx} className="p-2 text-right font-mono text-[var(--text-secondary)]">
                            {(r * 100).toFixed(2)}¢
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Save Bar with Mandatory Audit Reason */}
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-gold)]/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            placeholder="Required audit reason for change (e.g. Verified 2027 407 ETR rate update / Transponder installed)..."
            value={auditReason}
            onChange={(e) => setAuditReason(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider gold-button cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {saving ? "Saving..." : "Save Toll & Route Settings"}
          </button>
        </div>
      </form>

      {/* 4. Manual Toll Verification Queue (Pending Confirmation Bookings) */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3">
        <h4 className="font-display text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Manual 407 Toll Approval Queue ({pendingTollBookings.length})</span>
        </h4>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Bookings where automated 407 toll pricing was unavailable. Verifying a toll sends a revised quote for explicit customer approval — approved quotes are never silently overwritten.
        </p>

        {pendingTollBookings.length === 0 ? (
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            No bookings currently awaiting manual 407 toll verification.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingTollBookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-amber-500/35 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <strong className="text-[var(--accent-gold)]">{b.id}</strong> —{" "}
                    <span className="text-[var(--text-primary)] font-semibold">{b.customerName}</span> ({b.email})
                  </div>
                  <span className="text-[11px] text-amber-400 font-bold">{b.bookingStatus}</span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {b.pickup} → {b.dropoff} • {b.date} {b.time} • {b.vehicle || "Black SUV"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Verified 407 Toll (CAD)"
                    value={manualTollAmounts[b.id] || ""}
                    onChange={(e) =>
                      setManualTollAmounts({ ...manualTollAmounts, [b.id]: e.target.value })
                    }
                    className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    placeholder="Required reason / 407 calculator reference"
                    value={manualTollReasons[b.id] || ""}
                    onChange={(e) =>
                      setManualTollReasons({ ...manualTollReasons, [b.id]: e.target.value })
                    }
                    className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    disabled={approvingBookingId === b.id}
                    onClick={() => void handleApproveManualToll(b.id)}
                    className="px-4 py-2 rounded-lg text-xs font-bold gold-button cursor-pointer disabled:opacity-50"
                  >
                    {approvingBookingId === b.id ? "Sending..." : "Verify Toll & Send Revised Quote"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Estimated vs Actual Toll Reconciliation Ledger */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3">
        <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          Estimated vs Actual 407 ETR Toll Reconciliation ({reconciliations.length})
        </h4>
        {reconciliations.length === 0 ? (
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            407 Express bookings will automatically appear here for monthly 407 ETR statement reconciliation.
          </div>
        ) : (
          <div className="space-y-2.5">
            {reconciliations.slice(0, 20).map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-[var(--accent-gold)]">{rec.bookingId}</strong>
                    <span className="text-[var(--text-primary)] font-medium">{rec.customerName}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        rec.status === "Reconciled"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : rec.status === "Variance Flagged"
                            ? "bg-red-500/15 text-red-400"
                            : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {rec.routeSummary} ({rec.tripDate})
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Est: <strong className="text-[var(--text-primary)]">${rec.estimatedTollCad.toFixed(2)}</strong> • Actual:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {rec.actualBilledTollCad !== null ? `$${rec.actualBilledTollCad.toFixed(2)}` : "Pending"}
                    </strong>
                    {rec.varianceCad !== null && (
                      <span> • Variance: ${rec.varianceCad.toFixed(2)} CAD</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Actual 407 Bill ($)"
                    value={actualTollInputs[rec.bookingId] ?? (rec.actualBilledTollCad ?? "")}
                    onChange={(e) =>
                      setActualTollInputs({ ...actualTollInputs, [rec.bookingId]: e.target.value })
                    }
                    className="w-32 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    placeholder="Statement note"
                    value={reconNotes[rec.bookingId] ?? (rec.notes || "")}
                    onChange={(e) =>
                      setReconNotes({ ...reconNotes, [rec.bookingId]: e.target.value })
                    }
                    className="w-40 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    disabled={savingReconId === rec.bookingId}
                    onClick={() => void handleSaveReconciliation(rec)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold gold-button-outline cursor-pointer"
                  >
                    Reconcile
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Provider Error Logs, API Usage & Override Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3">
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-rose-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Toll Provider Error Logs ({errorLogs.length})</span>
          </h4>
          {errorLogs.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              No provider errors recorded.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {errorLogs.slice(0, 25).map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] space-y-0.5"
                >
                  <div className="flex justify-between text-[var(--text-primary)] font-semibold">
                    <span>{log.provider}</span>
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-rose-400">{log.message}</div>
                </div>
              ))}
            </div>
          )}

          {Object.keys(usageStats).length > 0 && (
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                API Quota &amp; Cache Monitoring (Current Runtime)
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {Object.entries(usageStats).map(([svc, st]) => (
                  <div
                    key={svc}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                  >
                    <div className="font-semibold text-[var(--text-primary)] truncate">{svc}</div>
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      Calls: {st.count} • Cache: {st.cacheHits} • Err: {st.errors}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3">
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-2">
            <History className="w-4 h-4" />
            <span>Manual Override &amp; Settings Audit Log ({settings.auditLogs.length})</span>
          </h4>
          {settings.auditLogs.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              All settings updates and manual toll approvals will be audited here with admin reason &amp; timestamp.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {settings.auditLogs.slice(0, 30).map((aud) => (
                <div
                  key={aud.id}
                  className="p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px] space-y-0.5"
                >
                  <div className="flex justify-between font-semibold text-[var(--text-primary)]">
                    <span>{aud.action}</span>
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      {new Date(aud.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[var(--accent-gold)]">Reason: {aud.reason}</div>
                  {aud.newValue && (
                    <div className="text-[10px] text-[var(--text-secondary)]">{aud.newValue}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
