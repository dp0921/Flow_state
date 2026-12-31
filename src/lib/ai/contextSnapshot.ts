import { shiftDateKey } from "@/lib/date";
import { computeMonthlyFinanceSummary } from "@/lib/finance";
import { PlannerStoreState } from "@/store/createPlannerSlice";
import {
  FocalEntityContext,
  WorkspaceContextSnapshot,
} from "@/types/assistant";

/**
 * Serialize a compressed, PII-free workspace snapshot for Tier 2 LLM context.
 */
export function buildWorkspaceContextSnapshot(
  planner: PlannerStoreState,
  activeRoute: string,
  focusedEntity?: FocalEntityContext
): WorkspaceContextSnapshot {
  const date = planner.selectedDate;
  const activeHabits = planner.habits.filter((h) => !h.archived);
  const todayLog = planner.habitLogs.find((l) => l.date === date);
  const doneIds = todayLog?.completedHabitIds ?? [];

  const getStreak = (habitId: string): number => {
    let streak = 0;
    const start = doneIds.includes(habitId) ? 0 : -1;
    for (let i = start; i > -60; i--) {
      const k = shiftDateKey(date, i);
      const log = planner.habitLogs.find((l) => l.date === k);
      if (log?.completedHabitIds.includes(habitId)) streak++;
      else break;
    }
    return streak;
  };

  const wellness = planner.wellnessDays.find((w) => w.date === date);
  const energyScale = Math.max(
    1,
    Math.min(5, Math.round((wellness?.energyPercent ?? 75) / 20))
  );

  const monthPrefix = date.slice(0, 7);
  const financeSummary = computeMonthlyFinanceSummary(
    planner.transactions,
    monthPrefix,
    planner.settings.monthlyBudget
  );

  const pendingTasks = planner.tasks
    .filter((t) => !t.completed)
    .slice(0, 10)
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority === 1 ? "high" : t.priority === 3 ? "low" : "medium",
      due: t.date === date ? "Today" : t.date,
    }));

  const currencyLabel =
    planner.settings.currencySymbol === "₹"
      ? "INR"
      : planner.settings.currencySymbol === "$"
      ? "USD"
      : planner.settings.currencySymbol === "€"
      ? "EUR"
      : "GBP";

  return {
    system_time: new Date().toISOString(),
    selected_date: date,
    today_metrics: {
      water_glasses: wellness?.waterGlasses ?? 0,
      water_goal: planner.settings.dailyWaterGoal,
      sleep_hours: wellness?.sleepHours ?? 7.5,
      mood_avg: wellness?.mood ?? 4,
      energy: energyScale,
    },
    active_habits: activeHabits.map((h) => ({
      id: h.id,
      name: h.title,
      completed: doneIds.includes(h.id),
      streak: getStreak(h.id),
    })),
    pending_tasks: pendingTasks,
    books: planner.books.map((b) => ({
      id: b.id,
      title: b.title,
      progressPercent: b.progressPercent,
    })),
    projects: planner.projects
      .filter((p) => !p.archived)
      .map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
      })),
    budget: {
      monthly_limit: planner.settings.monthlyBudget,
      spent_to_date: financeSummary.expense,
      currency: currencyLabel,
    },
    active_route: activeRoute,
    ...(focusedEntity ? { focused_entity: focusedEntity } : {}),
  };
}

export interface SystemIntelligenceInsight {
  lowEnergyWarning: boolean;
  energyAdvice?: string;
  correlationHint?: string;
}

/**
 * Compute lightweight deterministic behavioral intelligence from local stores.
 */
export function computeSystemInsights(
  planner: PlannerStoreState
): SystemIntelligenceInsight {
  const wellness = planner.wellnessDays.find(
    (w) => w.date === planner.selectedDate
  );
  const sleep = wellness?.sleepHours ?? 7.5;
  const energyScale = Math.round((wellness?.energyPercent ?? 75) / 20);
  const lowEnergyWarning = sleep < 6 || energyScale <= 2;

  const readHabit = planner.habits.find((h) =>
    h.title.toLowerCase().includes("read")
  );
  let correlationHint: string | undefined;
  if (readHabit && planner.wellnessDays.length >= 2) {
    const readDates = new Set(
      planner.habitLogs
        .filter((l) => l.completedHabitIds.includes(readHabit.id))
        .map((l) => l.date)
    );
    const readSleep = planner.wellnessDays.filter((d) => readDates.has(d.date));
    const otherSleep = planner.wellnessDays.filter((d) => !readDates.has(d.date));
    if (readSleep.length > 0 && otherSleep.length > 0) {
      const avgRead =
        readSleep.reduce((s, d) => s + d.sleepHours, 0) / readSleep.length;
      const avgOther =
        otherSleep.reduce((s, d) => s + d.sleepHours, 0) / otherSleep.length;
      const diff = Math.round((avgRead - avgOther) * 10) / 10;
      if (diff > 0) {
        correlationHint = `Cross-module signal: days with "${readHabit.title}" average +${diff}h more sleep.`;
      }
    }
  }

  return {
    lowEnergyWarning,
    energyAdvice: lowEnergyWarning
      ? `Logged ${sleep}h sleep & ${energyScale}/5 energy — consider shifting heavy deep work later and taking a 5-min 4-4-6 Breathe break.`
      : undefined,
    correlationHint,
  };
}
