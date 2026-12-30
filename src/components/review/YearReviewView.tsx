"use client";

import { BookOpen, Moon, Smile, Sparkles, Target, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/finance";
import { useActivePlanner } from "@/store/PlannerContext";

const MOOD_LABELS = ["—", "Low", "Tired", "Okay", "Good", "Great"];

export function YearReviewView() {
  const planner = useActivePlanner();
  const yearPrefix = planner.selectedDate.slice(0, 4);

  // 1. Habit consistency across logged days in year
  const activeHabits = planner.habits.filter((h) => !h.archived);
  const yearLogs = planner.habitLogs.filter((l) => l.date.startsWith(yearPrefix));
  const totalCheckins = yearLogs.reduce(
    (sum, log) => sum + log.completedHabitIds.length,
    0
  );
  const possibleCheckins = Math.max(1, yearLogs.length * Math.max(1, activeHabits.length));
  const habitConsistencyPct =
    yearLogs.length === 0 ? 0 : Math.min(100, Math.round((totalCheckins / possibleCheckins) * 100));

  // 2. Books finished
  const booksFinished = planner.books.filter((b) => b.progressPercent >= 100).length;

  // 3. Goals completed
  const goalsCompleted = planner.goals.filter((g) => g.progress >= 100).length;
  const avgGoalProgress =
    planner.goals.length === 0
      ? 0
      : Math.round(
          planner.goals.reduce((s, g) => s + g.progress, 0) / planner.goals.length
        );

  // 4. Total saved in year
  const totalSaved = planner.transactions
    .filter((t) => t.date.startsWith(yearPrefix) && t.type === "savings")
    .reduce((s, t) => s + t.amount, 0);

  // 5. Average sleep & mood
  const yearWellness = planner.wellnessDays.filter((w) =>
    w.date.startsWith(yearPrefix)
  );
  const avgSleep =
    yearWellness.length === 0
      ? 0
      : yearWellness.reduce((s, w) => s + w.sleepHours, 0) / yearWellness.length;

  const moodDays = yearWellness.filter((w) => typeof w.mood === "number");
  const avgMoodNum =
    moodDays.length === 0
      ? 0
      : moodDays.reduce((s, w) => s + (w.mood ?? 0), 0) / moodDays.length;
  const avgMoodLabel =
    avgMoodNum > 0 ? MOOD_LABELS[Math.round(avgMoodNum)] ?? "Good" : "No logs";

  const cards = [
    {
      label: "Habit consistency",
      value: `${habitConsistencyPct}%`,
      sub: `${totalCheckins} check-ins across ${yearLogs.length} logged days`,
      icon: Sparkles,
      accent: "text-emerald-300",
    },
    {
      label: "Books finished",
      value: `${booksFinished} / ${planner.books.length}`,
      sub: "Completed on your reading shelf",
      icon: BookOpen,
      accent: "text-sky-300",
    },
    {
      label: "Goals completed",
      value: `${goalsCompleted} / ${planner.goals.length}`,
      sub: `${avgGoalProgress}% average goal progress`,
      icon: Target,
      accent: "text-[var(--accent-soft)]",
    },
    {
      label: "Total saved",
      value: formatCurrency(totalSaved, planner.settings.currencySymbol),
      sub: `Recorded savings in ${yearPrefix}`,
      icon: Wallet,
      accent: "text-emerald-300",
    },
    {
      label: "Average sleep",
      value: `${avgSleep.toFixed(1)} h`,
      sub: `Across ${yearWellness.length} wellness days`,
      icon: Moon,
      accent: "text-violet-300",
    },
    {
      label: "Average mood",
      value: avgMoodNum > 0 ? `${avgMoodNum.toFixed(1)} / 5` : "—",
      sub: `Typical mood: ${avgMoodLabel}`,
      icon: Smile,
      accent: "text-amber-300",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-[var(--accent-soft)]">
          ANNUAL SUMMARY · {yearPrefix}
        </p>
        <h2 className="font-heading mt-1 text-3xl text-[var(--text-primary)]">
          {yearPrefix} in review, {planner.settings.name}
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Live metrics computed directly from your habits, books, goals,
          savings, and wellness logs.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <section
              key={card.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <p className="tabular-nums mt-3 text-3xl font-semibold text-[var(--text-primary)]">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {card.sub}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
