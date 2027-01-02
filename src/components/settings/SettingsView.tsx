"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Calendar,
  Check,
  Cloud,
  Download,
  History,
  KeyRound,
  Mail,
  RotateCcw,
  Shield,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import {
  APP_NAME,
  CATEGORY_LABELS,
  DEFAULT_CATEGORY_COLORS,
  LANGUAGES,
  LanguageCode,
  PlannerCategory,
  THEMES,
} from "@/config/app";
import { validateBackupJSON } from "@/db/backupSchema";
import { checkStorageHealth, StorageHealthReport } from "@/db/storageHealth";
import { getByokGeminiKey, setByokGeminiKey } from "@/lib/ai/assistantRouter";
import { toLocalDateKey } from "@/lib/date";
import { getDictionary } from "@/lib/i18n";
import { usePwaInstall } from "@/lib/pwaInstall";
import { useCloudSync } from "@/store/CloudSyncContext";
import { extractPayload } from "@/store/createPlannerSlice";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";
import { usePlannerStore } from "@/store/usePlannerStore";
import {
  AssistantPrivacyMode,
  CurrencySymbol,
  PlannerDataPayload,
  WaterUnit,
} from "@/types/planner";

const CURRENCIES: CurrencySymbol[] = ["₹", "$", "€", "£"];

export function SettingsView() {
  const planner = useActivePlanner();
  const { isDemoMode } = usePlannerMode();
  const {
    user,
    syncStatus,
    lastSyncedAt,
    pendingConflict,
    summaryPrefs,
    googleCalendarConnected,
    jarvisFeed,
    setCloudModalOpen,
    setSummaryModalOpen,
    setCalendarModalOpen,
    setJarvisModalOpen,
  } = useCloudSync();
  const { canInstall, promptInstall } = usePwaInstall();
  const createSnapshotNow = usePlannerStore((s) => s.createSnapshotNow);
  const restoreSnapshot = usePlannerStore((s) => s.restoreSnapshot);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [nameInput, setNameInput] = useState(planner.settings.name);
  const [waterGoalInput, setWaterGoalInput] = useState(
    String(planner.settings.dailyWaterGoal)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<PlannerDataPayload | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [simulatedSnapshot, setSimulatedSnapshot] = useState<string | null>(
    null
  );
  const [byokInput, setByokInput] = useState("");
  const [byokSaved, setByokSaved] = useState(false);
  const [storageHealth, setStorageHealth] =
    useState<StorageHealthReport | null>(null);

  useEffect(() => {
    setByokInput(getByokGeminiKey());
    void checkStorageHealth().then(setStorageHealth);
  }, []);

  const assistantMode: AssistantPrivacyMode =
    planner.settings.assistantPrivacyMode ?? "privacy_proxy";
  const dict = getDictionary(planner.settings.language ?? "en");

  const showToast = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2800);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    planner.updateSettings({
      name: nameInput.trim() || "Friend",
      dailyWaterGoal: Math.max(1, Math.min(20, Number(waterGoalInput) || 8)),
    });
    showToast("Preferences saved ✓");
  };

  const handleExport = () => {
    const payload = extractPayload(planner);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_NAME}-backup-${toLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup exported ✓");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportError(null);
    const text = await file.text();
    const res = validateBackupJSON(text);
    if (!res.valid || !res.data) {
      setImportError(res.error ?? "Invalid backup JSON.");
      return;
    }
    setPendingImport(res.data);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      {/* Account Status Banner */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
        <div>
          <h2 className="font-heading text-2xl text-[var(--text-primary)]">
            {dict.settings.accountStorage}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {isDemoMode
              ? "Demo Mode (In-memory sandbox — your IndexedDB stores are untouched)"
              : user
              ? `Signed in as ${user.email} · ${
                  pendingConflict
                    ? "Cloud backup differs — choose copy"
                    : syncStatus === "syncing"
                    ? "Syncing to Supabase…"
                    : syncStatus === "error"
                    ? "Sync issue — check Cloud Sync"
                    : lastSyncedAt
                    ? `Cloud synced (${new Date(lastSyncedAt).toLocaleTimeString()})`
                    : "Cloud sync ready"
                }`
              : "Guest (Offline-first · 100% local in client-side IndexedDB)"}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Daily execution runs 100% locally in client-side IndexedDB. &ldquo;Sign in with Email&rdquo; only creates an encrypted cloud backup snapshot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-1.5 text-xs font-medium text-[var(--status-success)]"
            >
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </span>
          )}

          <button
            type="button"
            onClick={() => setCalendarModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <Calendar className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            <span>
              {googleCalendarConnected ? "Google Calendar · Connected" : "Connect Google Calendar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setJarvisModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <Bot className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            <span>
              {jarvisFeed?.enabled ? "Jarvis · Syncing" : "Connect Jarvis"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSummaryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <Mail className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            <span>
              Email summary{summaryPrefs.enabled ? ` · ${summaryPrefs.frequency}` : ""}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCloudModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>{user ? "Cloud sync" : "Sign in with Email"}</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Make it yours */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-6">
          <h3 className="font-heading mb-4 text-2xl text-[var(--text-primary)]">
            {dict.settings.makeItYours}
          </h3>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                {dict.settings.yourName}
              </label>
              <input
                id="settings-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="settings-water-goal"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {dict.settings.dailyGlasses}
                </label>
                <input
                  id="settings-water-goal"
                  type="number"
                  min={1}
                  max={20}
                  value={waterGoalInput}
                  onChange={(e) => setWaterGoalInput(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-currency"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {dict.settings.currency}
                </label>
                <select
                  id="settings-currency"
                  value={planner.settings.currencySymbol}
                  onChange={(e) =>
                    planner.updateSettings({
                      currencySymbol: e.target.value as CurrencySymbol,
                    })
                  }
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-water-unit"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {dict.settings.waterUnit}
                </label>
                <select
                  id="settings-water-unit"
                  value={planner.settings.waterUnit}
                  onChange={(e) =>
                    planner.updateSettings({
                      waterUnit: e.target.value as WaterUnit,
                    })
                  }
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="ml">ml</option>
                  <option value="oz">oz</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              {dict.settings.saveChanges}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
            <span className="mb-2.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {dict.settings.colourThemes}
            </span>
            <div className="flex flex-wrap gap-2">
              {THEMES.map((t) => {
                const selected = planner.settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => planner.updateSettings({ theme: t.id })}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                      selected
                        ? "border-[var(--accent-soft)] bg-white/10 text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/5"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: t.dotColor }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
                {dict.settings.language}
              </span>
              <div className="language-selector-group flex flex-wrap gap-1.5">
                {LANGUAGES.map((lang) => {
                  const selected = (planner.settings.language ?? "en") === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      lang={lang.id}
                      onClick={() =>
                        planner.updateSettings({
                          language: lang.id as LanguageCode,
                        })
                      }
                      aria-pressed={selected}
                      className={`language-selector-btn rounded-xl border px-3 py-1.5 text-xs font-medium ${
                        selected
                          ? "border-[var(--accent-soft)] bg-white/10 text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)]"
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
                {dict.settings.categoryColours}
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CATEGORY_LABELS) as PlannerCategory[]).map(
                  (cat) => {
                    const colors =
                      planner.settings.categoryColors ??
                      DEFAULT_CATEGORY_COLORS;
                    return (
                      <label
                        key={cat}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                      >
                        <input
                          type="color"
                          value={colors[cat]}
                          onChange={(e) =>
                            planner.updateSettings({
                              categoryColors: {
                                ...colors,
                                [cat]: e.target.value,
                              },
                            })
                          }
                          className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span>{CATEGORY_LABELS[cat]}</span>
                      </label>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <div className="mb-2 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {dict.settings.aiPrivacy}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "offline_only",
                    label: "Offline Only",
                    desc: "Zero network calls",
                  },
                  {
                    id: "privacy_proxy",
                    label: "Privacy Proxy",
                    desc: "PII-scrubbed edge proxy",
                  },
                  {
                    id: "byok",
                    label: "BYOK Gemini",
                    desc: "Your private API key",
                  },
                ] as const
              ).map((opt) => {
                const active = assistantMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      planner.updateSettings({
                        assistantPrivacyMode: opt.id,
                      })
                    }
                    aria-pressed={active}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? "border-[var(--accent-soft)] bg-white/10 text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/5"
                    }`}
                  >
                    <p className="text-xs font-semibold">{opt.label}</p>
                    <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {assistantMode === "byok" && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5">
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[var(--accent-soft)]" />
                <input
                  type="password"
                  value={byokInput}
                  onChange={(e) => {
                    setByokInput(e.target.value);
                    setByokSaved(false);
                  }}
                  placeholder="Paste Gemini API key (stored only in localStorage)..."
                  aria-label="Gemini BYOK API key"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setByokGeminiKey(byokInput);
                    setByokSaved(true);
                    showToast(
                      byokInput.trim()
                        ? "BYOK key saved locally ✓"
                        : "BYOK key cleared ✓"
                    );
                  }}
                  className="rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  {byokSaved ? "Saved ✓" : "Save key"}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Your data + Automatic Snapshots */}
        <div className="space-y-4 lg:col-span-6">
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
            <h3 className="font-heading text-2xl text-[var(--text-primary)]">
              {dict.settings.localBackup}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Serialize all IndexedDB stores into a timestamped JSON file, validate and restore from disk, or test safely in Demo Mode.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Download className="h-3.5 w-3.5" />
                {dict.settings.downloadBackup}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5" />
                {dict.settings.restoreFromFile}
              </button>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    const payload = extractPayload(planner);
                    const json = JSON.stringify(payload);
                    const check = validateBackupJSON(json);
                    const kb = (new Blob([json]).size / 1024).toFixed(1);
                    setSimulatedSnapshot(
                      check.valid
                        ? `Simulated v${payload.version} snapshot (${kb} KB · ${payload.habits.length} habits, ${payload.tasks.length} tasks, ${payload.projects.length} projects) — schema verified without touching IndexedDB.`
                        : check.error ?? "Validation failed"
                    );
                    showToast("Simulated snapshot ✓");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  <History className="h-3.5 w-3.5" />
                  {dict.settings.simulateBackup}
                </button>
              )}

              {canInstall && (
                <button
                  type="button"
                  onClick={async () => {
                    const installed = await promptInstall();
                    if (installed) showToast("Added to Home Screen ✓");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-soft)]/40 bg-[var(--accent-primary)]/15 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-primary)]/25"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                  Add to Home Screen
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Import JSON backup"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {dict.settings.clearSampleData}
              </button>

              <button
                type="button"
                onClick={() => {
                  planner.restoreSampleData();
                  showToast("Sample data restored ✓");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {dict.settings.restoreSampleData}
              </button>
            </div>

            {simulatedSnapshot && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100"
              >
                {simulatedSnapshot}
              </p>
            )}

            {importError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {importError}
              </p>
            )}

            {storageHealth && (
              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    IndexedDB Storage Health
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      storageHealth.persisted
                        ? "bg-[var(--status-success)]/15 text-[var(--status-success)]"
                        : "bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    {storageHealth.persisted ? "Persistent Granted" : "Standard"}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                    style={{ width: `${Math.max(2, storageHealth.percentUsed)}%` }}
                  />
                </div>
                <p className="tabular-nums mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {storageHealth.usageMB} MB used
                  {storageHealth.quotaMB > 0
                    ? ` of ${storageHealth.quotaMB.toLocaleString()} MB quota`
                    : ""}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-2xl text-[var(--text-primary)]">
                  Automatic Snapshots
                </h3>
                <p className="tabular-nums text-xs text-[var(--text-muted)]">
                  {planner.snapshots.length} / 10 rolling snapshots stored
                </p>
              </div>
              <button
                type="button"
                disabled={isDemoMode}
                onClick={async () => {
                  await createSnapshotNow();
                  showToast("Snapshot saved ✓");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-40"
              >
                <History className="h-3.5 w-3.5" />
                Create snapshot now
              </button>
            </div>

            <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {planner.snapshots.map((snap) => (
                <li
                  key={snap.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {new Date(snap.createdAt).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {snap.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDemoMode}
                    onClick={async () => {
                      const ok = await restoreSnapshot(snap.id);
                      if (ok) showToast("Snapshot restored ✓");
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-white/10 disabled:opacity-40"
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Confirm JSON Import Modal */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-confirm-import"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setPendingImport(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              <h2
                id="settings-confirm-import"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                Confirm backup restore
              </h2>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Backup validated ({pendingImport.habits.length} habits,{" "}
              {pendingImport.tasks.length} tasks). Restoring will overwrite your
              current planner data.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  planner.replaceAllData(pendingImport);
                  setPendingImport(null);
                  showToast("Backup restored ✓");
                }}
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Overwrite & restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Sample Data Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-confirm-clear"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setConfirmClearOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <h2
              id="settings-confirm-clear"
              className="font-heading text-2xl text-[var(--text-primary)]"
            >
              Clear sample data?
            </h2>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              This clears all sample habits, tasks, goals, journal entries,
              books, projects, and transactions.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  planner.clearSampleData();
                  setConfirmClearOpen(false);
                  showToast("Sample data cleared ✓");
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Clear data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
