"use client";

import { useMemo, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Unlink,
  X,
} from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { useCloudSync } from "@/store/CloudSyncContext";
import { extractPayload } from "@/store/createPlannerSlice";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";

export function GoogleCalendarModal() {
  const {
    user,
    googleCalendarConnected,
    googleCalendarSyncing,
    googleCalendarAutoSync,
    googleCalendarTarget,
    googleCalendarDirection,
    lastGoogleSyncAt,
    lastGoogleSyncStats,
    setGoogleCalendarAutoSync,
    setGoogleCalendarTarget,
    setGoogleCalendarDirection,
    calendarModalOpen,
    setCalendarModalOpen,
    googleProviderEnabled,
    signInWithGoogle,
    syncGoogleCalendarNow,
    disconnectGoogleCalendar,
  } = useCloudSync();
  const planner = useActivePlanner();
  const { isDemoMode } = usePlannerMode();
  const containerRef = useRef<HTMLDivElement>(null);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  useFocusTrap(containerRef, calendarModalOpen, () =>
    setCalendarModalOpen(false)
  );

  const payload = useMemo(() => extractPayload(planner), [planner]);
  const eventCounts = useMemo(
    () => ({
      tasks: payload.tasks.length,
      blocks: (payload.scheduleBlocks ?? []).length,
      goals: payload.goals.length,
    }),
    [payload]
  );

  if (!calendarModalOpen) return null;

  const handleConnectGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok) {
      if (res.providerDisabled) setShowSetupGuide(true);
      setErrorMsg(res.error ?? "Could not start Google sign-in.");
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await syncGoogleCalendarNow();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Google Calendar sync failed.");
    } else {
      setStatusMsg(
        `Two-way sync complete ✓ (${res.created ?? 0} created, ${
          res.updated ?? 0
        } updated on Google · ${res.pulled ?? 0} pulled, ${
          res.deletedLocal ?? 0
        } removed locally${
          res.deletedRemote ? ` · ${res.deletedRemote} deleted on Google` : ""
        })`
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-cal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => setCalendarModalOpen(false)}
      />

      <div
        ref={containerRef}
        className="obsidian-glass relative z-10 w-full max-w-lg rounded-2xl p-5 shadow-2xl md:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)]/20 text-[var(--accent-soft)]">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="google-cal-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                Google Calendar Sync
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Async two-way sync between Google Calendar and flow_state
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCalendarModalOpen(false)}
            aria-label="Close Google Calendar sync dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--text-secondary)]">
              Planner items:{" "}
              <strong className="text-[var(--text-primary)]">
                {eventCounts.tasks} tasks
              </strong>{" "}
              ·{" "}
              <strong className="text-[var(--text-primary)]">
                {eventCounts.blocks} blocks
              </strong>{" "}
              ·{" "}
              <strong className="text-[var(--text-primary)]">
                {eventCounts.goals} goals
              </strong>
            </span>
            {googleCalendarConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-success)]">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </span>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {user
                    ? `Signed in as ${user.email}`
                    : "Sign in with Google to sync"}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {user
                    ? googleCalendarConnected
                      ? "Your flow_state account is authorized for two-way async Google Calendar sync."
                      : "Authorize Google Calendar on this same flow_state account to sync tasks, events, and time blocks both ways."
                    : "Log in with Google so your cloud backup and Google Calendar stay synced two ways under one account."}
                </p>
              </div>
            </div>

            {isDemoMode ? (
              <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Exit Demo Mode to sign in with your Google account and sync events.
              </p>
            ) : !user || !googleCalendarConnected ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConnectGoogle()}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                {user
                  ? "Authorize Google Calendar on this account"
                  : "Continue with Google"}
              </button>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    Target Google Calendar
                  </span>
                  <select
                    value={googleCalendarTarget}
                    onChange={(e) =>
                      setGoogleCalendarTarget(
                        e.target.value === "primary" ? "primary" : "flow_state"
                      )
                    }
                    aria-label="Target Google Calendar"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1 text-xs text-[var(--text-primary)]"
                  >
                    <option value="flow_state">Dedicated &ldquo;flow_state&rdquo;</option>
                    <option value="primary">Primary Calendar</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    Sync direction
                  </span>
                  <select
                    value={googleCalendarDirection}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGoogleCalendarDirection(
                        val === "push_only" || val === "pull_only"
                          ? val
                          : "two_way"
                      );
                    }}
                    aria-label="Google Calendar sync direction"
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1 text-xs text-[var(--text-primary)]"
                  >
                    <option value="two_way">Two-way (Google ↔ flow_state)</option>
                    <option value="push_only">Push only (flow_state → Google)</option>
                    <option value="pull_only">Pull only (Google → flow_state)</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    Auto-sync asynchronously (edits, focus &amp; background)
                  </span>
                  <input
                    type="checkbox"
                    checked={googleCalendarAutoSync}
                    onChange={(e) =>
                      setGoogleCalendarAutoSync(e.target.checked)
                    }
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busy || googleCalendarSyncing}
                    onClick={() => void handleSyncNow()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        busy || googleCalendarSyncing ? "animate-spin" : ""
                      }`}
                    />
                    {busy || googleCalendarSyncing
                      ? "Syncing both ways..."
                      : "Sync two-way now"}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void disconnectGoogleCalendar()}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    Disconnect
                  </button>
                </div>

                {lastGoogleSyncAt && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Last Google Calendar sync:{" "}
                    {new Date(lastGoogleSyncAt).toLocaleString()}
                    {lastGoogleSyncStats
                      ? ` (${lastGoogleSyncStats.created} pushed, ${lastGoogleSyncStats.updated} updated, ${lastGoogleSyncStats.pulled} pulled)`
                      : ""}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
            <span>
              Events sync idempotently both ways using timestamps and content matching — changes in Google Calendar pull into flow_state automatically and local edits push back without duplicates.
            </span>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {errorMsg}
            </p>
          )}
          {(showSetupGuide || googleProviderEnabled === false) && (
            <div className="space-y-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] text-amber-100">
              <p className="font-semibold">
                One-time Supabase Google OAuth setup required:
              </p>
              <ol className="list-inside list-decimal space-y-1 text-amber-100/90">
                <li>
                  In Google Cloud Console, enable <strong>Google Calendar API</strong> and create an OAuth Web Client with Authorized Redirect URI:{" "}
                  <code className="break-all rounded bg-black/30 px-1 py-0.5 text-[10px]">
                    {SUPABASE_URL ? `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/callback` : "https://<your-project>.supabase.co/auth/v1/callback"}
                  </code>
                </li>
                <li>
                  In Supabase Dashboard → <strong>Authentication → Providers → Google</strong>, toggle Enable ON and paste the Client ID &amp; Secret.
                </li>
                <li>
                  Add{" "}
                  <code className="break-all rounded bg-black/30 px-1 py-0.5 text-[10px]">
                    https://flow-state-sigma-jade.vercel.app/auth/confirm
                  </code>{" "}
                  to Supabase Auth → URL Configuration → Redirect URLs.
                </li>
              </ol>
            </div>
          )}
          {statusMsg && (
            <p
              role="status"
              className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-2 text-xs text-[var(--status-success)]"
            >
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
