"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Mail, Send, X } from "lucide-react";
import { buildPlannerDigest } from "@/lib/summary";
import { SummaryFrequency, SummaryPreferences } from "@/lib/supabase/sync";
import { useCloudSync } from "@/store/CloudSyncContext";
import { extractPayload } from "@/store/createPlannerSlice";
import { useActivePlanner } from "@/store/PlannerContext";

const HOUR_OPTIONS = Array.from({ length: 17 }, (_, idx) => idx + 6); // 06:00 - 22:00

export function EmailSummaryModal() {
  const planner = useActivePlanner();
  const {
    user,
    summaryPrefs,
    summaryModalOpen,
    setSummaryModalOpen,
    updateSummaryPrefs,
  } = useCloudSync();

  const [draft, setDraft] = useState<SummaryPreferences>(summaryPrefs);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(summaryPrefs);
  }, [summaryPrefs, summaryModalOpen]);

  useEffect(() => {
    if (!summaryModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSummaryModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setSummaryModalOpen, summaryModalOpen]);

  const payload = useMemo(() => extractPayload(planner), [planner]);
  const digest = useMemo(
    () =>
      buildPlannerDigest(
        payload,
        planner.selectedDate,
        draft,
        user?.email ?? null
      ),
    [draft, payload, planner.selectedDate, user?.email]
  );

  if (!summaryModalOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    const res = await updateSummaryPrefs({
      ...draft,
      lastDigestGeneratedAt: new Date().toISOString(),
    });
    setSaving(false);
    if (!res.ok) {
      setStatusMsg(res.error ?? "Unable to save preferences.");
    } else {
      setStatusMsg(
        user
          ? "Summary preferences saved to Supabase ✓"
          : "Preferences saved locally ✓ (sign in to store in cloud)"
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(digest.plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg("Copy blocked by browser clipboard permissions.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([digest.plainText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flow_state-${draft.frequency}-summary-${planner.selectedDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mailtoHref = `mailto:${encodeURIComponent(
    user?.email ?? ""
  )}?subject=${encodeURIComponent(digest.subject)}&body=${encodeURIComponent(
    digest.plainText
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-summary-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setSummaryModalOpen(false)}
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-[820px] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-soft)]/30 bg-[var(--accent-primary)]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-soft)]">
              <Mail className="h-3 w-3" />
              <span>Email Summary & Digest</span>
            </div>
            <h2
              id="email-summary-modal-title"
              className="font-heading mt-2 text-2xl text-[var(--text-primary)]"
            >
              Calm progress digest
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {user
                ? `Preferences synced for ${user.email}`
                : "Preview your digest offline or sign in to save your schedule to Supabase."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSummaryModalOpen(false)}
            aria-label="Close email summary modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Digest schedule & sections */}
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 md:col-span-5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[var(--text-primary)]">
              <span>Enable digest schedule</span>
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, enabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
            </label>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-[var(--text-secondary)]">
                Frequency
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(["daily", "weekly"] as SummaryFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, frequency: freq }))}
                    aria-pressed={draft.frequency === freq}
                    className={`rounded-lg border py-1.5 text-xs font-semibold capitalize transition-colors ${
                      draft.frequency === freq
                        ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/5"
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="summary-send-hour"
                className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Preferred time
              </label>
              <select
                id="summary-send-hour"
                value={draft.sendHour}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, sendHour: Number(e.target.value) }))
                }
                className="tabular-nums w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {HOUR_OPTIONS.map((hr) => (
                  <option key={hr} value={hr}>
                    {String(hr).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Include in digest
              </span>
              {(
                [
                  { key: "includeHabits", label: "Habits & Garden" },
                  { key: "includeTasks", label: "Tasks & Focus" },
                  { key: "includeWellness", label: "Wellness & Sleep" },
                  { key: "includeFinance", label: "Monthly Finance" },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={draft[item.key]}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, [item.key]: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save summary preferences"}
            </button>

            {statusMsg && (
              <p
                role="status"
                className="rounded-lg border border-[var(--status-success)]/35 bg-[var(--status-success)]/15 px-2.5 py-1.5 text-[11px] text-[var(--status-success)]"
              >
                {statusMsg}
              </p>
            )}
          </div>

          {/* Right: Live Email Preview */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 md:col-span-7">
            <div className="space-y-2">
              <div className="border-b border-[var(--border-subtle)] pb-2">
                <p className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Live Digest Preview
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                  {digest.subject}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {digest.greeting}
                </p>
              </div>

              <div className="space-y-2">
                {digest.sections.map((section) => (
                  <div
                    key={section.title}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 px-2.5 py-2"
                  >
                    <p className="text-[11px] font-semibold text-[var(--accent-soft)]">
                      {section.title}
                    </p>
                    <ul className="mt-0.5 space-y-0.5 text-[11.5px] text-[var(--text-secondary)]">
                      {section.items.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-white/5 px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-primary)] hover:bg-white/10"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? "Copied" : "Copy digest"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .txt</span>
              </button>

              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-primary)] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Open in Mail</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
