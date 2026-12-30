"use client";

import { useEffect, useState } from "react";
import { Compass, Mail, RotateCcw, Sparkles, X } from "lucide-react";
import { APP_NAME } from "@/config/app";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";

/**
 * Shown after creating an account so new users know pre-loaded entries are sample data
 * and can choose to reset to a clean slate or explore the demo data first.
 */
export function SampleDataOnboardingModal() {
  const planner = useActivePlanner();
  const { isDemoMode } = usePlannerMode();
  const {
    user,
    sampleOnboardingOpen,
    pendingConfirmationEmail,
    dismissSampleOnboarding,
    pushLocalToCloud,
  } = useCloudSync();

  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!sampleOnboardingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissSampleOnboarding();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dismissSampleOnboarding, sampleOnboardingOpen]);

  if (!sampleOnboardingOpen) return null;

  const activeHabits = planner.habits.filter((h) => !h.archived).length;
  const taskCount = planner.tasks.length;
  const goalCount = planner.goals.length;

  const handleResetData = async () => {
    setResetting(true);
    try {
      planner.clearSampleData();
      if (user && !isDemoMode) {
        await pushLocalToCloud();
      }
      dismissSampleOnboarding();
    } finally {
      setResetting(false);
    }
  };

  const handleExploreDemo = () => {
    dismissSampleOnboarding();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-onboarding-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={dismissSampleOnboarding}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-soft)]/35 bg-[var(--accent-primary)]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-soft)]">
            <Sparkles className="h-3 w-3" />
            <span>Welcome to {APP_NAME}</span>
          </div>

          <button
            type="button"
            onClick={dismissSampleOnboarding}
            aria-label="Close welcome dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="sample-onboarding-title"
          className="font-heading text-2xl text-[var(--text-primary)]"
        >
          Sample data is currently loaded
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          Your account has been created. Right now {APP_NAME} is pre-filled
          with example entries ({activeHabits} habits, {taskCount} tasks,{" "}
          {goalCount} goals, finance, and journal notes) so you can preview how
          everything connects.
        </p>

        {pendingConfirmationEmail && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--status-success)]/35 bg-[var(--status-success)]/12 p-3 text-[11.5px] text-[var(--status-success)]">
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Check <strong>{pendingConfirmationEmail}</strong> for your
              confirmation link to enable automatic cloud sync across devices.
            </span>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 text-[11.5px] text-[var(--text-muted)]">
          You can start with an empty planner right now or keep exploring the
          demo entries and clear sample data anytime in{" "}
          <strong className="text-[var(--text-secondary)]">Settings</strong>.
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={resetting}
            onClick={handleResetData}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{resetting ? "Resetting…" : "Reset data (Start fresh)"}</span>
          </button>

          <button
            type="button"
            disabled={resetting}
            onClick={handleExploreDemo}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Explore demo data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
