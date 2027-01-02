"use client";

import { useCallback, useRef, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  GitMerge,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import { APP_NAME } from "@/config/app";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useCloudSync } from "@/store/CloudSyncContext";
import { usePlannerMode } from "@/store/PlannerContext";

type AuthTab = "signin" | "signup" | "magic";

export function CloudSyncModal() {
  const {
    isConfigured,
    user,
    syncStatus,
    syncError,
    lastSyncedAt,
    pendingConflict,
    e2eeEnabled,
    e2eeLockedEnvelope,
    enableE2eePassphrase,
    unlockCloudWithPassphrase,
    disableE2eePassphrase,
    mergeCloudAndLocal,
    cloudModalOpen,
    setCloudModalOpen,
    signInWithPassword,
    signUpWithPassword,
    sendMagicLink,
    signInWithGoogle,
    signOut,
    pushLocalToCloud,
    pullCloudToLocal,
  } = useCloudSync();
  const { isDemoMode } = usePlannerMode();

  const [tab, setTab] = useState<AuthTab>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passphraseInput, setPassphraseInput] = useState("");
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const closeModal = useCallback(
    () => setCloudModalOpen(false),
    [setCloudModalOpen]
  );

  useFocusTrap(modalRef, cloudModalOpen, closeModal);

  if (!cloudModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    if (!email.trim()) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (tab !== "magic" && password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (tab === "signin") {
        const res = await signInWithPassword(email, password);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to sign in.");
        } else {
          setFeedback("Signed in ✓ Checking cloud sync...");
          setPassword("");
        }
      } else if (tab === "signup") {
        const res = await signUpWithPassword(email, password);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to create account.");
        } else if (res.needsConfirmation) {
          setFeedback(
            "Account created ✓ Check your inbox for the confirmation link."
          );
          setPassword("");
        } else {
          setFeedback("Account created & signed in ✓");
          setPassword("");
        }
      } else {
        const res = await sendMagicLink(email);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to send sign-in link.");
        } else {
          setFeedback("Magic sign-in link sent ✓ Check your inbox.");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setCloudModalOpen(false)}
      />

      <div
        ref={modalRef}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-soft)]/30 bg-[var(--accent-primary)]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-soft)]">
              <Cloud className="h-3 w-3" />
              <span>{APP_NAME} Cloud Sync</span>
            </div>
            <h2
              id="cloud-sync-modal-title"
              className="font-heading mt-2 text-2xl text-[var(--text-primary)]"
            >
              {user ? "Cloud account connected" : "Sync across devices"}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setCloudModalOpen(false)}
            aria-label="Close cloud sync modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isConfigured && (
          <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            Supabase environment variables are not configured in this build.
            Local IndexedDB storage remains active offline.
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-[10.5px] font-medium text-[var(--status-success)]">
                  <CheckCircle2 className="h-3 w-3" />
                  {syncStatus === "syncing"
                    ? "Syncing…"
                    : syncStatus === "synced"
                    ? "Synced"
                    : syncStatus === "error"
                    ? "Error"
                    : "Ready"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {lastSyncedAt
                  ? `Last synced ${new Date(lastSyncedAt).toLocaleString()}`
                  : "Encrypted in Supabase with Row-Level Security"}
              </p>
            </div>

            {isDemoMode && (
              <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                Demo mode is active — automatic cloud push is paused so demo
                edits never overwrite your real backup.
              </p>
            )}

            {e2eeLockedEnvelope && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Encrypted cloud backup locked</span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Enter your E2EE sync passphrase to decrypt and inspect your remote snapshot cleanly.
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="password"
                    value={passphraseInput}
                    onChange={(e) => setPassphraseInput(e.target.value)}
                    placeholder="Enter E2EE passphrase..."
                    aria-label="Unlock E2EE passphrase"
                    className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await unlockCloudWithPassphrase(passphraseInput);
                      if (!res.ok) setErrorMsg(res.error ?? "Wrong passphrase");
                      else {
                        setErrorMsg(null);
                        setPassphraseInput("");
                        setFeedback("Encrypted snapshot unlocked ✓");
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Unlock className="h-3 w-3" />
                    Unlock
                  </button>
                </div>
              </div>
            )}

            {pendingConflict && (
              <div className="rounded-xl border border-[var(--accent-soft)]/35 bg-[var(--accent-primary)]/10 p-3.5 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  Cloud backup differs from this device
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Cloud snapshot saved{" "}
                  {new Date(pendingConflict.updatedAt).toLocaleString()} (
                  {pendingConflict.payload.habits.length} habits,{" "}
                  {pendingConflict.payload.tasks.length} tasks). Choose how to reconcile:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isDemoMode || syncStatus === "syncing"}
                    onClick={async () => {
                      const ok = await mergeCloudAndLocal();
                      if (ok) setFeedback("Smart merged both devices & synced ✓");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
                  >
                    <GitMerge className="h-3.5 w-3.5" />
                    Smart Merge
                  </button>
                  <button
                    type="button"
                    disabled={isDemoMode || syncStatus === "syncing"}
                    onClick={async () => {
                      const ok = await pullCloudToLocal();
                      if (ok) setFeedback("Cloud backup pulled to this device ✓");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
                  >
                    <CloudDownload className="h-3.5 w-3.5" />
                    Use cloud copy
                  </button>
                  <button
                    type="button"
                    disabled={isDemoMode || syncStatus === "syncing"}
                    onClick={async () => {
                      const ok = await pushLocalToCloud();
                      if (ok) setFeedback("Local planner pushed to cloud ✓");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-40"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Keep local & upload
                  </button>
                </div>
              </div>
            )}

            {/* Zero-Knowledge E2EE Passphrase & Recovery Key Setup */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <KeyRound className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                  Zero-Knowledge E2EE Sync
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    e2eeEnabled
                      ? "bg-[var(--status-success)]/15 text-[var(--status-success)]"
                      : "bg-white/5 text-[var(--text-muted)]"
                  }`}
                >
                  {e2eeEnabled ? "AES-GCM Active" : "Optional"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Derives a 256-bit AES-GCM key locally (PBKDF2 310k). Supabase only stores ciphertext.
              </p>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="password"
                  value={passphraseInput}
                  onChange={(e) => setPassphraseInput(e.target.value)}
                  placeholder={
                    e2eeEnabled
                      ? "Update E2EE passphrase..."
                      : "Set sync passphrase (min 8 chars)..."
                  }
                  aria-label="E2EE sync passphrase"
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={passphraseInput.trim().length < 8}
                  onClick={async () => {
                    const { recoveryKey: rk } = await enableE2eePassphrase(
                      passphraseInput
                    );
                    setRecoveryKey(rk);
                    setPassphraseInput("");
                    setFeedback("E2EE enabled ✓ Save your 24-char recovery key.");
                  }}
                  className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
                >
                  Enable E2EE
                </button>
                {e2eeEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      disableE2eePassphrase();
                      setRecoveryKey(null);
                      setFeedback("E2EE passphrase cleared from this browser.");
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] px-2 py-1.5 text-[10.5px] text-[var(--text-muted)] hover:bg-white/5"
                  >
                    Lock
                  </button>
                )}
              </div>

              {recoveryKey && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[var(--status-success)]/35 bg-[var(--status-success)]/10 px-2.5 py-1.5">
                  <code className="text-[11px] font-mono text-[var(--text-primary)]">
                    {recoveryKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(recoveryKey);
                      setFeedback("Recovery key copied ✓");
                    }}
                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-success)] hover:bg-white/10"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
              )}
            </div>

            {syncError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {syncError}
              </p>
            )}

            {feedback && (
              <p
                role="status"
                className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-2 text-xs text-[var(--status-success)]"
              >
                {feedback}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isDemoMode || syncStatus === "syncing"}
                  onClick={async () => {
                    const ok = await pushLocalToCloud();
                    if (ok) setFeedback("Synced to cloud ✓");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncStatus === "syncing" ? "animate-spin" : ""
                    }`}
                  />
                  Push to cloud
                </button>
                <button
                  type="button"
                  disabled={isDemoMode || syncStatus === "syncing"}
                  onClick={async () => {
                    const ok = await pullCloudToLocal();
                    if (ok) setFeedback("Pulled latest cloud backup ✓");
                    else setErrorMsg("No cloud backup found for this account yet.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-40"
                >
                  <CloudDownload className="h-3.5 w-3.5" />
                  Pull
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  setFeedback(null);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={!isConfigured || submitting}
              onClick={async () => {
                setErrorMsg(null);
                setFeedback(null);
                const res = await signInWithGoogle();
                if (!res.ok) setErrorMsg(res.error ?? "Google sign-in failed.");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/8 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/14 disabled:opacity-50"
            >
              <span>Continue with Google (Syncs Cloud + Calendar)</span>
            </button>

            <div className="flex items-center gap-2 text-[10.5px] text-[var(--text-muted)]">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span>or use email</span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <div
              role="tablist"
              aria-label="Cloud sign-in mode"
              className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1 text-xs"
            >
              {(
                [
                  { id: "signin", label: "Sign In" },
                  { id: "signup", label: "Create Account" },
                  { id: "magic", label: "Magic Link" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => {
                    setTab(item.id);
                    setErrorMsg(null);
                    setFeedback(null);
                  }}
                  className={`rounded-lg py-1.5 font-semibold transition-colors ${
                    tab === item.id
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="cloud-sync-email"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="cloud-sync-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] py-2.5 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              {tab !== "magic" && (
                <div>
                  <label
                    htmlFor="cloud-sync-password"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      id="cloud-sync-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        tab === "signup"
                          ? "At least 6 characters"
                          : "Your password"
                      }
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] py-2.5 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                >
                  {errorMsg}
                </p>
              )}

              {feedback && (
                <p
                  role="status"
                  className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-2 text-xs text-[var(--status-success)]"
                >
                  {feedback}
                </p>
              )}

              <button
                type="submit"
                disabled={!isConfigured || submitting}
                className="w-full rounded-xl bg-[var(--accent-primary)] py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
              >
                {submitting
                  ? "Connecting…"
                  : tab === "signin"
                  ? "Sign in & sync"
                  : tab === "signup"
                  ? "Create account"
                  : "Send magic sign-in link"}
              </button>
            </form>

            <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
              <span>
                Protected by Supabase Row-Level Security — only your signed-in
                user ID can read or write your synced planner data.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
