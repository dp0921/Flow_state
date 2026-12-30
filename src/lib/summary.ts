import { APP_NAME } from "@/config/app";
import { formatToolbarDate, shiftDateKey } from "@/lib/date";
import { computeMonthlyFinanceSummary, formatCurrency } from "@/lib/finance";
import { SummaryPreferences } from "@/lib/supabase/sync";
import { MoodLevel, PlannerDataPayload } from "@/types/planner";

const MOOD_LABELS: Record<MoodLevel, string> = {
  1: "Low",
  2: "Tired",
  3: "Okay",
  4: "Good",
  5: "Great",
};

export interface DigestSection {
  title: string;
  items: string[];
}

export interface PlannerDigest {
  subject: string;
  periodLabel: string;
  greeting: string;
  sections: DigestSection[];
  plainText: string;
}

/**
 * Generate a human-readable Daily or Weekly progress digest from local planner data.
 */
export function buildPlannerDigest(
  payload: PlannerDataPayload,
  referenceDate: string,
  prefs: SummaryPreferences,
  recipientEmail?: string | null
): PlannerDigest {
  const daysBack = prefs.frequency === "daily" ? 0 : 6;
  const startDate = shiftDateKey(referenceDate, -daysBack);
  const windowDates: string[] = [];
  for (let i = 0; i <= daysBack; i += 1) {
    windowDates.push(shiftDateKey(startDate, i));
  }
  const dateSet = new Set(windowDates);

  const periodLabel =
    prefs.frequency === "daily"
      ? formatToolbarDate(referenceDate)
      : `${formatToolbarDate(startDate)} – ${formatToolbarDate(referenceDate)}`;

  const activeHabits = payload.habits.filter((h) => !h.archived);
  const sections: DigestSection[] = [];

  if (prefs.includeHabits) {
    const possible = Math.max(1, activeHabits.length * windowDates.length);
    let completedChecks = 0;
    for (const date of windowDates) {
      const log = payload.habitLogs.find((l) => l.date === date);
      completedChecks +=
        log?.completedHabitIds.filter((id) =>
          activeHabits.some((h) => h.id === id)
        ).length ?? 0;
    }
    const rate = Math.round((completedChecks / possible) * 100);
    const todayLog = payload.habitLogs.find((l) => l.date === referenceDate);
    const todayCount =
      todayLog?.completedHabitIds.filter((id) =>
        activeHabits.some((h) => h.id === id)
      ).length ?? 0;

    sections.push({
      title: "Habits & Garden",
      items: [
        `${todayCount} of ${activeHabits.length} habits blooming on ${formatToolbarDate(referenceDate)}`,
        `${completedChecks} / ${possible} total check-ins (${rate}% consistency)`,
      ],
    });
  }

  if (prefs.includeTasks) {
    const scopedTasks = payload.tasks.filter((t) => dateSet.has(t.date));
    const doneCount = scopedTasks.filter((t) => t.completed).length;
    const upcoming = scopedTasks
      .filter((t) => !t.completed)
      .slice(0, 3)
      .map((t) => (t.time ? `${t.time} ${t.title}` : t.title));

    sections.push({
      title: "Tasks & Focus",
      items: [
        `${doneCount} of ${scopedTasks.length} scheduled tasks completed`,
        upcoming.length > 0
          ? `Up next: ${upcoming.join(", ")}`
          : "All scheduled tasks checked off",
      ],
    });
  }

  if (prefs.includeWellness) {
    const scopedWellness = payload.wellnessDays.filter((w) => dateSet.has(w.date));
    const avgSleep =
      scopedWellness.length > 0
        ? (
            scopedWellness.reduce((sum, w) => sum + w.sleepHours, 0) /
            scopedWellness.length
          ).toFixed(1)
        : "0.0";
    const avgWater =
      scopedWellness.length > 0
        ? (
            scopedWellness.reduce((sum, w) => sum + w.waterGlasses, 0) /
            scopedWellness.length
          ).toFixed(1)
        : "0.0";
    const moods = scopedWellness
      .map((w) => w.mood)
      .filter((m): m is MoodLevel => Boolean(m));
    const avgMood =
      moods.length > 0
        ? MOOD_LABELS[
            Math.round(
              moods.reduce((a, b) => a + b, 0) / moods.length
            ) as MoodLevel
          ]
        : "Not logged";

    sections.push({
      title: "Wellness Check-in",
      items: [
        `Average sleep: ${avgSleep}h · Water: ${avgWater} / ${payload.settings.dailyWaterGoal} glasses`,
        `Mood trend: ${avgMood}`,
      ],
    });
  }

  if (prefs.includeFinance) {
    const monthPrefix = referenceDate.slice(0, 7);
    const fin = computeMonthlyFinanceSummary(
      payload.transactions,
      monthPrefix,
      payload.settings.monthlyBudget
    );
    const cur = payload.settings.currencySymbol;
    sections.push({
      title: `Finance (${monthPrefix})`,
      items: [
        `Spent: ${formatCurrency(fin.expense, cur)} · Saved: ${formatCurrency(fin.savings, cur)}`,
        `Budget remaining: ${formatCurrency(fin.remainingBudget, cur)}`,
      ],
    });
  }

  const topGoal = payload.goals[0];
  if (topGoal) {
    sections.push({
      title: "Goals & Reading",
      items: [
        `Top goal: ${topGoal.title} (${topGoal.progress}%)`,
        payload.books[0]
          ? `Currently reading: ${payload.books[0].title} (${payload.books[0].progressPercent}%)`
          : "No book in progress yet",
      ],
    });
  }

  const userName = payload.settings.name || "Friend";
  const subject = `${APP_NAME} ${prefs.frequency === "daily" ? "Daily" : "Weekly"} Summary — ${periodLabel}`;
  const greeting = recipientEmail
    ? `Hi ${userName} (${recipientEmail}), here is your ${prefs.frequency} summary:`
    : `Hi ${userName}, here is your ${prefs.frequency} summary:`;

  const plainLines = [
    subject,
    "=".repeat(subject.length),
    "",
    greeting,
    "",
    ...sections.flatMap((section) => [
      section.title.toUpperCase(),
      ...section.items.map((line) => `• ${line}`),
      "",
    ]),
    `Generated by ${APP_NAME} offline planner`,
  ];

  return {
    subject,
    periodLabel,
    greeting,
    sections,
    plainText: plainLines.join("\n"),
  };
}
