"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";

export function JarvisSyncModal() {
  const {
    user,
    jarvisFeed,
    jarvisModalOpen,
    setJarvisModalOpen,
    setCloudModalOpen,
    toggleJarvisFeed,
    regenerateJarvisToken,
    syncJarvisNow,
  } = useCloudSync();
  const planner = useActivePlanner();
  const { isDemoMode } = usePlannerMode();
  const containerRef = useRef<HTMLDivElement>(null);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useFocusTrap(containerRef, jarvisModalOpen, () => setJarvisModalOpen(false));

  const counts = useMemo(
    () => ({
      tasks: planner.tasks.filter((t) => !t.completed).length,
      habits: planner.habits.filter((h) => !h.archived).length,
    }),
    [planner.habits, planner.tasks]
  );

  if (!jarvisModalOpen) return null;

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://flow-state-sigma-jade.vercel.app";
  const token = jarvisFeed?.feedToken ?? "";
  const stateUrl = `${origin}/api/jarvis/state`;
  const inboxUrl = `${origin}/api/jarvis/inbox`;

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleToggle = async (next: boolean) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await toggleJarvisFeed(next);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Failed to update Jarvis sync.");
    } else {
      setStatusMsg(
        next
          ? "Jarvis two-way sync enabled ✓ Tasks & habits now auto-sync."
          : "Jarvis sync paused."
      );
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await syncJarvisNow();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not sync Jarvis bridge.");
    } else {
      const imported = res.imported ?? 0;
      setStatusMsg(
        imported > 0
          ? `Synced ✓ Imported ${imported} item(s) from Jarvis & pushed latest state.`
          : "Synced ✓ Latest tasks & habits pushed to Jarvis feed."
      );
    }
  };

  const handleRotate = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await regenerateJarvisToken();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not rotate Jarvis token.");
    } else {
      setStatusMsg("Jarvis API token rotated ✓ Update the token in Jarvis.");
    }
  };

  const samplePostCurl = token
    ? `curl -X POST "${inboxUrl}" \\\n  -H "Authorization: Bearer ${token}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"kind":"task","title":"Review notes from Jarvis","priority":1}'`
    : "";

  const sampleGetCurl = token
    ? `curl "${stateUrl}" \\\n  -H "Authorization: Bearer ${token}"`
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jarvis-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => setJarvisModalOpen(false)}
      />

      <div
        ref={containerRef}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl md:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)]/20 text-[var(--accent-soft)]">
              <Bot className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="jarvis-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                Connect Jarvis
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Two-way sync for tasks &amp; habits (safe alongside E2EE)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setJarvisModalOpen(false)}
            aria-label="Close Jarvis sync dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--text-secondary)]">
              Sharing with Jarvis:{" "}
              <strong className="text-[var(--text-primary)]">
                {counts.tasks} pending tasks
              </strong>{" "}
              ·{" "}
              <strong className="text-[var(--text-primary)]">
                {counts.habits} active habits
              </strong>
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Two-Way Jarvis API Bridge
              </span>
              <span className="rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--status-success)]">
                Tasks &amp; Habits only
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Mirrors only your tasks, habits, and habit completions so Jarvis
              stays up to date even with E2EE enabled—while keeping your
              journal, finance, and wellness private.
            </p>

            {!user || isDemoMode ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {isDemoMode
                    ? "Exit Demo Mode and sign in to Cloud Sync to enable Jarvis."
                    : "Sign in to Cloud Sync to generate your private Jarvis token."}
                </p>
                {!isDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setJarvisModalOpen(false);
                      setCloudModalOpen(true);
                    }}
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    Sign in to connect
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    Enable two-way Jarvis sync
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(jarvisFeed?.enabled)}
                    disabled={busy}
                    onChange={(e) => void handleToggle(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {jarvisFeed?.enabled && token && (
                  <div className="space-y-2.5">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Read Tasks &amp; Habits (GET)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("stateUrl", stateUrl)}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-soft)] hover:underline"
                        >
                          {copiedKey === "stateUrl" ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedKey === "stateUrl" ? "Copied" : "Copy URL"}
                        </button>
                      </div>
                      <code className="mt-1 block break-all text-[10px] text-[var(--text-muted)]">
                        {stateUrl}
                      </code>
                    </div>

                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Add / Toggle Task or Habit (POST)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("inboxUrl", inboxUrl)}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-soft)] hover:underline"
                        >
                          {copiedKey === "inboxUrl" ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedKey === "inboxUrl" ? "Copied" : "Copy URL"}
                        </button>
                      </div>
                      <code className="mt-1 block break-all text-[10px] text-[var(--text-muted)]">
                        {inboxUrl}
                      </code>
                    </div>

                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Bearer Token
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("token", token)}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-soft)] hover:underline"
                        >
                          {copiedKey === "token" ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedKey === "token" ? "Copied" : "Copy token"}
                        </button>
                      </div>
                      <code className="mt-1 block break-all text-[10px] text-[var(--text-muted)]">
                        {token}
                      </code>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSyncNow()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Sync now
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => copyText("getCurl", sampleGetCurl)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedKey === "getCurl" ? "Copied GET" : "Copy GET cURL"}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => copyText("postCurl", samplePostCurl)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedKey === "postCurl" ? "Copied POST" : "Copy POST cURL"}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRotate()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-primary)]"
                      >
                        Rotate token
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
            <span>
              Requires running <code>supabase/jarvis_bridge.sql</code> once in
              your Supabase SQL Editor. Treat your Bearer token like a password.
            </span>
          </p>

          {statusMsg && (
            <p
              role="status"
              className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-2 text-xs text-[var(--status-success)]"
            >
              {statusMsg}
            </p>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
