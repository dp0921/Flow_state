"use client";

import { useState } from "react";
import { Check, ChevronRight, Flame, Plus, Star, Trash2 } from "lucide-react";
import { DEFAULT_CATEGORY_COLORS, NavRouteId } from "@/config/app";
import { guessCategory } from "@/lib/assistant";
import { shiftDateKey } from "@/lib/date";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { MoodLevel } from "@/types/planner";
import { HabitFlowerIcon } from "@/components/habits/HabitFlowerIcon";
import { NightGardenBanner } from "@/components/overview/NightGardenBanner";
import { ScheduleBlocksCard } from "@/components/overview/ScheduleBlocksCard";
import { WeekStrip } from "@/components/overview/WeekStrip";
import { ZenPebblesCard } from "@/components/overview/ZenPebblesCard";
import { SleepWidget } from "@/components/wellness/SleepWidget";
import { WaterWidget } from "@/components/wellness/WaterWidget";

const QUICK_MOODS: { value: MoodLevel; label: string }[] = [
  { value: 1, label: "Low" },
  { value: 2, label: "Tired" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
];

interface OverviewViewProps {
  onNavigate: (route: NavRouteId) => void;
  focusTrigger?: number;
  focusMinutes?: number;
}

export function OverviewView({
  onNavigate,
  focusTrigger = 0,
  focusMinutes,
}: OverviewViewProps) {
  const planner = useActivePlanner();
  const { isDemoMode, enterDemoMode, exitDemoMode } = usePlannerMode();
  const { runWithUndo } = useUndoToast();
  const [taskFilter, setTaskFilter] = useState<"all" | "active" | "done">("all");
  const [quickTaskTitle, setQuickTaskTitle] = useState("");

  const activeHabits = planner.habits.filter((h) => !h.archived);
  const todayLog = planner.habitLogs.find((l) => l.date === planner.selectedDate);
  const completedIds = todayLog?.completedHabitIds ?? [];
  const completedCount = completedIds.filter((id) =>
    activeHabits.some((h) => h.id === id)
  ).length;
  const habitPct =
    activeHabits.length === 0
      ? 0
      : Math.round((completedCount / activeHabits.length) * 100);

  // Compute current consecutive streak ending at selectedDate (or yesterday)
  const getHabitStreak = (habitId: string): number => {
    let streak = 0;
    const startOffset = completedIds.includes(habitId) ? 0 : -1;
    for (let i = startOffset; i > -60; i--) {
      const dateKey = shiftDateKey(planner.selectedDate, i);
      const log = planner.habitLogs.find((l) => l.date === dateKey);
      if (log?.completedHabitIds.includes(habitId)) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const todayTasks = planner.tasks
    .filter((t) => t.date === planner.selectedDate)
    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
  const remainingTasksCount = todayTasks.filter((t) => !t.completed).length;

  const filteredTasks = todayTasks.filter((t) => {
    if (taskFilter === "active") return !t.completed;
    if (taskFilter === "done") return t.completed;
    return true;
  });

  const nextTask = todayTasks.find((t) => !t.completed) ?? todayTasks[0];
  const upNextLabel = nextTask ? nextTask.title : "Plan the week";

  const wellness = planner.wellnessDays.find(
    (w) => w.date === planner.selectedDate
  ) ?? {
    date: planner.selectedDate,
    waterGlasses: 0,
    sleepHours: 7.5,
    mood: 4 as MoodLevel,
    energyPercent: 75,
  };

  const energyPips = Math.max(1, Math.min(5, Math.round(wellness.energyPercent / 20)));
  const activeMoodLabel =
    QUICK_MOODS.find((m) => m.value === (wellness.mood ?? 4))?.label ?? "Good";

  const categoryColors =
    planner.settings.categoryColors ?? DEFAULT_CATEGORY_COLORS;
  const language = planner.settings.language ?? "en";

  const dayBlocks = (planner.scheduleBlocks ?? []).filter(
    (b) => b.date === planner.selectedDate
  );
  const doneBlocksCount = dayBlocks.filter((b) => b.completed).length;

  const routines = planner.routines ?? [];
  const doneRoutinesCount = routines.filter((r) =>
    r.completedDates.includes(planner.selectedDate)
  ).length;

  const doneTasksCount = todayTasks.filter((t) => t.completed).length;

  const zenDimensions = [
    {
      key: "habits",
      label: "Habits & Garden",
      done: completedCount,
      total: activeHabits.length,
      color: categoryColors.self,
      route: "habits" as NavRouteId,
    },
    {
      key: "tasks",
      label: "Daily Tasks",
      done: doneTasksCount,
      total: todayTasks.length,
      color: categoryColors.work,
      route: "calendar" as NavRouteId,
    },
    {
      key: "schedule",
      label: "Time Blocks",
      done: doneBlocksCount,
      total: dayBlocks.length,
      color: categoryColors.personal,
      route: "overview" as NavRouteId,
    },
    {
      key: "routines",
      label: "Routines",
      done: doneRoutinesCount,
      total: routines.length,
      color: categoryColors.home,
      route: "habits" as NavRouteId,
    },
    {
      key: "hydration",
      label: "Hydration Goal",
      done: Math.min(wellness.waterGlasses, planner.settings.dailyWaterGoal),
      total: planner.settings.dailyWaterGoal,
      color: categoryColors.fitness,
      route: "wellness" as NavRouteId,
    },
  ];

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTaskTitle.trim();
    if (!trimmed) return;
    planner.addTask({
      title: trimmed,
      date: planner.selectedDate,
      completed: false,
      category: guessCategory(trimmed),
      priority: 2,
    });
    setQuickTaskTitle("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <NightGardenBanner
        selectedDate={planner.selectedDate}
        userName={planner.settings.name}
        upNextLabel={upNextLabel}
        habits={activeHabits}
        completedHabitIds={completedIds}
        isDemoMode={isDemoMode}
        onToggleDemo={isDemoMode ? exitDemoMode : enterDemoMode}
        onPlanWeek={() => onNavigate("calendar")}
        onToggleHabit={(habitId) =>
          planner.toggleHabitForDate(habitId, planner.selectedDate)
        }
        externalFocusTrigger={focusTrigger}
        externalFocusMinutes={focusMinutes}
        language={language}
      />

      <WeekStrip
        selectedDate={planner.selectedDate}
        onSelectDate={planner.setSelectedDate}
      />

      {/* Row 1: Daily Habits (7 cols) + Interactive Today's Tasks (5 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h3 className="font-heading text-xl text-[var(--text-primary)]">
                Daily habits
              </h3>
              <button
                type="button"
                onClick={() => onNavigate("habits")}
                className="inline-flex items-center gap-1 tabular-nums text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <span>
                  {completedCount} / {activeHabits.length} done
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--bg-input)]">
                <div
                  className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
                  style={{ width: `${habitPct}%` }}
                />
              </div>
              <span className="tabular-nums text-xs font-semibold text-[var(--status-success)]">
                {habitPct}%
              </span>
            </div>
          </div>

          {activeHabits.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No active habits.{" "}
              <button
                type="button"
                onClick={() => onNavigate("habits")}
                className="text-[var(--accent-soft)] underline"
              >
                Add habits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {activeHabits.slice(0, 6).map((habit) => {
                const done = completedIds.includes(habit.id);
                const streak = getHabitStreak(habit.id);
                return (
                  <div
                    key={habit.id}
                    className={`group flex flex-col justify-between rounded-xl border p-3 transition-all hover:-translate-y-0.5 ${
                      done
                        ? "border-[var(--status-success)]/45 shadow-sm"
                        : "border-white/10 hover:border-[var(--accent-soft)]/35"
                    }`}
                    style={{ backgroundColor: `var(${habit.colorToken})` }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        planner.toggleHabitForDate(habit.id, planner.selectedDate)
                      }
                      aria-pressed={done}
                      className="flex w-full flex-col text-left"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold text-white/90 tabular-nums">
                          <Flame className="h-2.5 w-2.5 text-amber-300" />
                          {streak}d
                        </span>
                        <span
                          className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${
                            done
                              ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                              : "border-white/35 bg-black/20"
                          }`}
                        >
                          {done ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <HabitFlowerIcon
                          colorToken={habit.colorToken}
                          size={18}
                          bloomed
                        />
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {habit.title}
                          </p>
                          <p className="text-[11px] text-white/75">
                            {habit.targetLabel}
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-1.5 text-[10.5px] opacity-85 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() =>
                          planner.toggleHabitForDate(habit.id, planner.selectedDate)
                        }
                        className="font-semibold text-white hover:underline"
                      >
                        {done ? "Undo" : "Mark done"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("habits")}
                        className="text-white/75 hover:text-white"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Interactive Today's Tasks Card with Inline Quick-Add */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-xl text-[var(--text-primary)]">
                  Today&apos;s tasks
                </h3>
                <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-soft)]">
                  {remainingTasksCount} left
                </span>
              </div>

              <div
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5 text-[11px]"
                role="group"
                aria-label="Filter today's tasks"
              >
                {(["all", "active", "done"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTaskFilter(f)}
                    aria-pressed={taskFilter === f}
                    className={`rounded-md px-2 py-0.5 capitalize transition-colors ${
                      taskFilter === f
                        ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <ul className="max-h-[195px] space-y-2 overflow-y-auto pr-1">
              {filteredTasks.length === 0 ? (
                <li className="py-6 text-center text-xs text-[var(--text-muted)]">
                  No tasks match this filter.
                </li>
              ) : (
                filteredTasks.map((t) => (
                  <li
                    key={t.id}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs transition-colors hover:border-[var(--accent-soft)]/35"
                  >
                    <button
                      type="button"
                      onClick={() => planner.toggleTask(t.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          t.completed
                            ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                            : "border-white/30"
                        }`}
                      >
                        {t.completed ? <Check className="h-2.5 w-2.5" /> : null}
                      </span>
                      <span
                        className={`truncate ${
                          t.completed
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {t.title}
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {t.time && (
                        <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                          {t.time}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          planner.updateTask(t.id, { topThree: !t.topThree })
                        }
                        aria-label={t.topThree ? "Remove Top 3 pin" : "Pin to Top 3"}
                        title="Pin to Top 3 priority"
                        className={`rounded-md p-1 transition-colors ${
                          t.topThree
                            ? "text-amber-400"
                            : "text-[var(--text-muted)] opacity-50 hover:opacity-100"
                        }`}
                      >
                        <Star
                          className={`h-3 w-3 ${t.topThree ? "fill-current" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runWithUndo(`Removed "${t.title}"`, () =>
                            planner.deleteTask(t.id)
                          )
                        }
                        aria-label={`Delete task ${t.title}`}
                        className="rounded-md p-1 text-[var(--text-muted)] opacity-50 hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

          <form onSubmit={handleQuickAddTask} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={quickTaskTitle}
              onChange={(e) => setQuickTaskTitle(e.target.value)}
              placeholder="+ Add a task for today..."
              aria-label="Quick add task for today"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </section>
      </div>

      {/* Row 2: 3-Column Bento — Water (4 cols) + Sleep (4 cols) + Quick Mood & Energy (4 cols) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <WaterWidget
            glasses={wellness.waterGlasses}
            goal={planner.settings.dailyWaterGoal}
            unit={planner.settings.waterUnit}
            onChangeGlasses={(next) =>
              planner.setWaterGlasses(planner.selectedDate, next)
            }
            compact
          />
        </div>

        <div className="md:col-span-4">
          <SleepWidget
            sleepHours={wellness.sleepHours}
            onChangeHours={(next) =>
              planner.setSleepHours(planner.selectedDate, next)
            }
          />
        </div>

        <section className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:col-span-4 md:p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-heading text-xl text-[var(--text-primary)]">
                Mood & Energy
              </h3>
              <span className="tabular-nums text-xs font-medium text-[var(--status-success)]">
                {activeMoodLabel} · {energyPips}/5
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Quick daily check-in
            </p>

            <div
              className="mt-4 grid grid-cols-5 gap-1.5"
              role="group"
              aria-label="Quick mood pills"
            >
              {QUICK_MOODS.map((m) => {
                const selected = (wellness.mood ?? 4) === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => planner.setMood(planner.selectedDate, m.value)}
                    aria-pressed={selected}
                    className={`min-w-0 flex items-center justify-center rounded-xl border px-1.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected
                        ? "border-[var(--accent-soft)]/50 bg-[var(--accent-primary)]/25 text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">Energy level</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {wellness.energyPercent}%
              </span>
            </div>
            <div className="flex items-center gap-1.5" role="group" aria-label="Energy level pips">
              {[1, 2, 3, 4, 5].map((pip) => {
                const filled = pip <= energyPips;
                return (
                  <button
                    key={pip}
                    type="button"
                    onClick={() =>
                      planner.setEnergyPercent(planner.selectedDate, pip * 20)
                    }
                    aria-label={`Set energy ${pip * 20}%`}
                    className={`h-2.5 flex-1 rounded-full transition-colors ${
                      filled
                        ? "bg-[var(--status-success)]"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-input)] hover:bg-white/10"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Zen Pebbles Daily Balance (5 cols) + Interactive Time-Blocking Schedule (7 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ZenPebblesCard
            dimensions={zenDimensions}
            categoryColors={categoryColors}
            language={language}
            onNavigate={onNavigate}
          />
        </div>
        <div className="lg:col-span-7">
          <ScheduleBlocksCard
            selectedDate={planner.selectedDate}
            blocks={planner.scheduleBlocks ?? []}
            categoryColors={categoryColors}
            language={language}
            onAddBlock={(b) => planner.addScheduleBlock(b)}
            onToggleBlock={(id) => planner.toggleScheduleBlock(id)}
            onDeleteBlock={(id) => planner.deleteScheduleBlock(id)}
          />
        </div>
      </div>
    </div>
  );
}
