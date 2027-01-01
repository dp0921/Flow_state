"use client";

import { useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { buildIcsCalendar, downloadIcsFile } from "@/lib/calendar/icsBuilder";
import { useCloudSync } from "@/store/CloudSyncContext";
import { extractPayload } from "@/store/createPlannerSlice";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";

export function AppleCalendarModal() {
  const {
    user,
    calendarFeed,
    calendarModalOpen,
    setCalendarModalOpen,
    setCloudModalOpen,
    toggleAppleCalendarFeed,
    regenerateAppleCalendarToken,
    syncAppleCalendarFeedNow,
  } = useCloudSync();
  const planner = useActivePlanner();
  const { isDemoMode } = usePlannerMode();
  const containerRef = useRef<HTMLDivElement>(null);

  const [includeCompleted, setIncludeCompleted] = useState(true);
  const [includeGoals, setIncludeGoals] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useFocusTrap(containerRef, calendarModalOpen, () => setCalendarModalOpen(false));

  const payload = useMemo(() => extractPayload(planner), [planner]);
  const eventCounts = useMemo(
    () => ({
      tasks: payload.tasks.filter((t) => includeCompleted || !t.completed).length,
      blocks: (payload.scheduleBlocks ?? []).filter(
        (b) => includeCompleted || !b.completed
      ).length,
      goals: includeGoals ? payload.goals.length : 0,
    }),
    [includeCompleted, includeGoals, payload]
  );

  if (!calendarModalOpen) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://flow-state-sigma-jade.vercel.app";
  const httpsFeedUrl = calendarFeed?.feedToken
    ? `${origin}/api/calendar/feed?token=${calendarFeed.feedToken}`
    : null;
  const webcalUrl = httpsFeedUrl
    ? httpsFeedUrl.replace(/^https?:\/\//i, "webcal://")
    : null;

  const handleToggleAutoSync = async (next: boolean) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await toggleAppleCalendarFeed(next);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Failed to update Apple Calendar sync.");
    } else {
      setStatusMsg(
        next
          ? "Auto-sync enabled ✓ Changes now upload automatically to your feed."
          : "Auto-sync paused."
      );
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await syncAppleCalendarFeedNow();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not upload calendar feed.");
    } else {
      setStatusMsg("Uploaded latest tasks & time blocks to Apple Calendar feed ✓");
    }
  };

  const handleRegenerate = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await regenerateAppleCalendarToken();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not rotate feed link.");
    } else {
      setStatusMsg("Private feed link rotated ✓ Re-subscribe in Apple Calendar.");
    }
  };

  const handleDownloadIcs = () => {
    const ics = buildIcsCalendar(payload, {
      includeCompleted,
      includeGoals,
    });
    downloadIcsFile(ics, "flow-state-2027-calendar.ics");
    setStatusMsg("Downloaded .ics file ✓ Double-click to open in Apple Calendar.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apple-cal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => setCalendarModalOpen(false)}
      />

      <div
        ref={containerRef}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl md:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)]/20 text-[var(--accent-soft)]">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="apple-cal-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                Connect MacBook Calendar
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Sync flow_state events automatically to macOS Calendar.app
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCalendarModalOpen(false)}
            aria-label="Close MacBook Calendar sync dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Summary counts */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--text-secondary)]">
              Ready to sync:{" "}
              <strong className="text-[var(--text-primary)]">
                {eventCounts.tasks} tasks
              </strong>{" "}
              ·{" "}
              <strong className="text-[var(--text-primary)]">
                {eventCounts.blocks} blocks
              </strong>
              {includeGoals ? ` · ${eventCounts.goals} goal deadlines` : ""}
            </span>
          </div>

          {/* Section 1: Automatic Live Subscription (webcal://) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Live Auto-Sync Subscription (macOS Calendar)
                  </span>
                  <span className="rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--status-success)]">
                    Auto-updates
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Uploads your schedule automatically on every save so macOS
                  Calendar refreshes events via{" "}
                  <code className="text-[var(--accent-soft)]">webcal://</code>.
                </p>
              </div>
            </div>

            {!user || isDemoMode ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {isDemoMode
                    ? "Exit Demo Mode and sign in to Cloud Sync to host your live webcal:// feed."
                    : "Sign in to Cloud Sync to generate your private live MacBook Calendar feed."}
                </p>
                {!isDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarModalOpen(false);
                      setCloudModalOpen(true);
                    }}
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    Sign in to connect
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    Auto-upload changes to OS Calendar feed
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(calendarFeed?.enabled)}
                    disabled={busy}
                    onChange={(e) => void handleToggleAutoSync(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {calendarFeed?.enabled && webcalUrl && httpsFeedUrl && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={webcalUrl}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open in Apple Calendar
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(webcalUrl);
                          setCopiedUrl(true);
                          setTimeout(() => setCopiedUrl(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
                      >
                        {copiedUrl ? (
                          <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedUrl ? "Copied URL" : "Copy webcal URL"}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSyncNow()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 disabled:opacity-40"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`}
                        />
                        Sync now
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3 text-[var(--status-success)]" />
                        Tip: In macOS Calendar, set Auto-refresh to Every 5
                        minutes.
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRegenerate()}
                        className="text-[var(--accent-soft)] hover:underline disabled:opacity-40"
                      >
                        Rotate link
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Direct Offline .ics Export */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Instant One-Click Import (.ics — Works Offline)
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Export your schedule directly to Apple Calendar.app without a
              cloud account.
            </p>

            <div className="mt-2.5 flex flex-wrap gap-4 text-[11.5px] text-[var(--text-secondary)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeCompleted}
                  onChange={(e) => setIncludeCompleted(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Include completed tasks
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeGoals}
                  onChange={(e) => setIncludeGoals(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Include goal deadlines
              </label>
            </div>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
              Download .ics for Apple Calendar
            </button>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {errorMsg}
            </p>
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
