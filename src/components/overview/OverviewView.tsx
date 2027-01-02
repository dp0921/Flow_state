"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronRight,
  Flame,
  LayoutGrid,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { DEFAULT_CATEGORY_COLORS, NavRouteId } from "@/config/app";
import { guessCategory } from "@/lib/assistant";
import { shiftDateKey } from "@/lib/date";
import { getDictionary } from "@/lib/i18n";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";
import { useCircadian } from "@/store/CircadianContext";
import { useUndoToast } from "@/store/UndoToastContext";
import {
  getDefaultOverviewLayout,
  LAYOUT_PRESETS,
  loadOverviewLayout,
  OverviewLayoutConfig,
  OverviewWidgetId,
  saveOverviewLayout,
} from "@/types/layout";
import { MoodLevel } from "@/types/planner";
import { HabitFlowerIcon } from "@/components/habits/HabitFlowerIcon";
import { NightGardenBanner } from "@/components/overview/NightGardenBanner";
import { OverviewCustomizerPanel } from "@/components/overview/OverviewCustomizerPanel";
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

const WIDGET_COL_CLASS: Record<OverviewWidgetId, string> = {
  focus_timer: "lg:col-span-12",
  habit_garden: "lg:col-span-12",
  seven_day_strip: "lg:col-span-12",
  daily_habits: "lg:col-span-7",
  quick_tasks: "lg:col-span-5",
  water_tracker: "lg:col-span-4",
  sleep_tracker: "lg:col-span-4",
  mood_energy: "lg:col-span-4",
  balance_pebbles: "lg:col-span-5",
  time_blocking: "lg:col-span-7",
};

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
  const { focusDimActive } = useCircadian();
  const { isDemoMode, enterDemoMode, exitDemoMode } = usePlannerMode();
  const { runWithUndo } = useUndoToast();
  const [taskFilter, setTaskFilter] = useState<"all" | "active" | "done">("all");
  const [quickTaskTitle, setQuickTaskTitle] = useState("");

  // Customizable layout state persisted to localStorage
  const [layout, setLayout] = useState<OverviewLayoutConfig>(
    getDefaultOverviewLayout
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [dragWidgetId, setDragWidgetId] = useState<OverviewWidgetId | null>(null);

  // Focus completion -> Bookshelf progress prompt modal state
  const [bookPromptId, setBookPromptId] = useState<string | null>(null);
  const [bookPromptPct, setBookPromptPct] = useState<number>(0);

  useEffect(() => {
    setLayout(loadOverviewLayout());
  }, []);

  const updateLayout = (next: OverviewLayoutConfig) => {
    setLayout(next);
    saveOverviewLayout(next);
  };

  const activeHabits = planner.habits.filter((h) => !h.archived);
  const todayLog = planner.habitLogs.find((l) => l.date === planner.selectedDate);
  const completedIds = useMemo(
    () => todayLog?.completedHabitIds ?? [],
    [todayLog]
  );
  const completedCount = completedIds.filter((id) =>
    activeHabits.some((h) => h.id === id)
  ).length;
  const habitPct =
    activeHabits.length === 0
      ? 0
      : Math.round((completedCount / activeHabits.length) * 100);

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

  const energyPips = Math.max(
    1,
    Math.min(5, Math.round(wellness.energyPercent / 20))
  );
  const activeMoodLabel =
    QUICK_MOODS.find((m) => m.value === (wellness.mood ?? 4))?.label ?? "Good";

  const categoryColors =
    planner.settings.categoryColors ?? DEFAULT_CATEGORY_COLORS;
  const language = planner.settings.language ?? "en";
  const dict = getDictionary(language);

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

  const handleFocusComplete = useCallback(
    (target: string) => {
      if (target.startsWith("habit:")) {
        const habitId = target.slice(6);
        const habit = planner.habits.find((h) => h.id === habitId);
        if (habit && !completedIds.includes(habitId)) {
          planner.toggleHabitForDate(habitId, planner.selectedDate);
        }
        if (
          habit &&
          habit.title.toLowerCase().includes("read") &&
          planner.books.length > 0
        ) {
          setBookPromptId(planner.books[0].id);
          setBookPromptPct(planner.books[0].progressPercent);
        }
      } else if (target.startsWith("book:")) {
        const bookId = target.slice(5);
        const book = planner.books.find((b) => b.id === bookId);
        const readHabit = activeHabits.find((h) =>
          h.title.toLowerCase().includes("read")
        );
        if (readHabit && !completedIds.includes(readHabit.id)) {
          planner.toggleHabitForDate(readHabit.id, planner.selectedDate);
        }
        if (book) {
          setBookPromptId(book.id);
          setBookPromptPct(book.progressPercent);
        }
      }
    },
    [activeHabits, completedIds, planner]
  );

  const hiddenSet = new Set<OverviewWidgetId>(layout.hidden);
  const focusIdx = layout.order.indexOf("focus_timer");
  const gardenIdx = layout.order.indexOf("habit_garden");
  const showFocus = !hiddenSet.has("focus_timer");
  const showGarden = !hiddenSet.has("habit_garden");
  const gardenIntegratedInBanner =
    showFocus && showGarden && Math.abs(focusIdx - gardenIdx) <= 1;

  const visibleOrder = layout.order.filter((id) => {
    if (hiddenSet.has(id)) return false;
    if (id === "habit_garden" && gardenIntegratedInBanner) return false;
    return true;
  });

  const handleWidgetDrop = (targetId: OverviewWidgetId) => {
    if (!dragWidgetId || dragWidgetId === targetId) return;
    const fromIdx = layout.order.indexOf(dragWidgetId);
    const toIdx = layout.order.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const nextOrder = [...layout.order];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    setDragWidgetId(null);
    updateLayout({
      ...layout,
      preset: "custom",
      order: nextOrder,
    });
  };

  const renderWidget = (id: OverviewWidgetId) => {
    switch (id) {
      case "focus_timer":
        return (
          <NightGardenBanner
            selectedDate={planner.selectedDate}
            userName={planner.settings.name}
            upNextLabel={upNextLabel}
            habits={activeHabits}
            books={planner.books}
            completedHabitIds={completedIds}
            isDemoMode={isDemoMode}
            onToggleDemo={isDemoMode ? exitDemoMode : enterDemoMode}
            onPlanWeek={() => onNavigate("calendar")}
            onToggleHabit={(habitId) =>
              planner.toggleHabitForDate(habitId, planner.selectedDate)
            }
            onFocusComplete={handleFocusComplete}
            externalFocusTrigger={focusTrigger}
            externalFocusMinutes={focusMinutes}
            language={language}
            showFocusTimer
            showHabitGarden={gardenIntegratedInBanner}
          />
        );

      case "habit_garden":
        return (
          <NightGardenBanner
            selectedDate={planner.selectedDate}
            userName={planner.settings.name}
            upNextLabel={upNextLabel}
            habits={activeHabits}
            books={planner.books}
            completedHabitIds={completedIds}
            isDemoMode={isDemoMode}
            onToggleDemo={isDemoMode ? exitDemoMode : enterDemoMode}
            onPlanWeek={() => onNavigate("calendar")}
            onToggleHabit={(habitId) =>
              planner.toggleHabitForDate(habitId, planner.selectedDate)
            }
            language={language}
            showFocusTimer={false}
            showHabitGarden
          />
        );

      case "seven_day_strip":
        return (
          <WeekStrip
            selectedDate={planner.selectedDate}
            onSelectDate={planner.setSelectedDate}
          />
        );

      case "daily_habits":
        return (
          <section className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h3 className="font-heading text-xl text-[var(--text-primary)]">
                  {dict.overview.dailyHabits}
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate("habits")}
                  className="inline-flex items-center gap-1 tabular-nums text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <span>
                    {completedCount} / {activeHabits.length} {dict.overview.doneSuffix}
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
                      className={`group flex flex-col justify-between rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 ${
                        done
                          ? "border-[var(--status-success)]/55 shadow-sm"
                          : "border-[var(--habit-tile-border)] hover:border-[var(--accent-soft)]/45"
                      }`}
                      style={{ backgroundColor: `var(${habit.colorToken})` }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          planner.toggleHabitForDate(
                            habit.id,
                            planner.selectedDate
                          )
                        }
                        aria-pressed={done}
                        className="flex w-full flex-col text-left"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--habit-tile-muted)]"
                            style={{ backgroundColor: "var(--habit-tile-badge-bg)" }}
                          >
                            <Flame className="h-2.5 w-2.5 text-amber-500" />
                            {streak}d
                          </span>
                          <span
                            className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${
                              done
                                ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                                : "border-[var(--border-strong)] bg-white/10"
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
                            <p className="text-xs font-semibold text-[var(--habit-tile-text)]">
                              {habit.title}
                            </p>
                            <p className="text-[11px] text-[var(--habit-tile-muted)]">
                              {habit.targetLabel}
                            </p>
                          </div>
                        </div>
                      </button>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--habit-tile-border)] pt-1.5 text-[10.5px] opacity-85 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() =>
                            planner.toggleHabitForDate(
                              habit.id,
                              planner.selectedDate
                            )
                          }
                          className="font-semibold text-[var(--habit-tile-text)] hover:underline"
                        >
                          {done ? dict.overview.undo : dict.overview.markDone}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate("habits")}
                          className="text-[var(--habit-tile-muted)] hover:text-[var(--habit-tile-text)]"
                        >
                          {dict.overview.details}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case "quick_tasks":
        return (
          <section className="obsidian-glass flex h-full flex-col justify-between rounded-2xl p-4 md:p-5">
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-xl text-[var(--text-primary)]">
                    {dict.overview.todaysTasks}
                  </h3>
                  <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-soft)]">
                    {remainingTasksCount} {dict.overview.leftSuffix}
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
                    {dict.overview.noTasksMatch}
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
                              : "border-[var(--border-strong)]"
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
                          aria-label={
                            t.topThree ? "Remove Top 3 pin" : "Pin to Top 3"
                          }
                          title="Pin to Top 3 priority"
                          className={`rounded-md p-1 transition-colors ${
                            t.topThree
                              ? "text-amber-400"
                              : "text-[var(--text-muted)] opacity-50 hover:opacity-100"
                          }`}
                        >
                          <Star
                            className={`h-3 w-3 ${
                              t.topThree ? "fill-current" : ""
                            }`}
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

            <form
              onSubmit={handleQuickAddTask}
              className="mt-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder={dict.overview.addTaskPlaceholder}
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
        );

      case "water_tracker":
        return (
          <WaterWidget
            glasses={wellness.waterGlasses}
            goal={planner.settings.dailyWaterGoal}
            unit={planner.settings.waterUnit}
            onChangeGlasses={(next) =>
              planner.setWaterGlasses(planner.selectedDate, next)
            }
            compact
          />
        );

      case "sleep_tracker": {
        const sleepHistory = Array.from({ length: 7 }, (_, i) => {
          const dateKey = shiftDateKey(planner.selectedDate, -(6 - i));
          const row = planner.wellnessDays.find((w) => w.date === dateKey);
          return {
            date: dateKey,
            hours: row?.sleepHours ?? (dateKey === planner.selectedDate ? wellness.sleepHours : 0),
          };
        });
        return (
          <SleepWidget
            sleepHours={wellness.sleepHours}
            onChangeHours={(next) =>
              planner.setSleepHours(planner.selectedDate, next)
            }
            historyDays={sleepHistory}
            onOpenBreathe={() => onNavigate("wellness")}
          />
        );
      }

      case "mood_energy":
        return (
          <section className="obsidian-glass flex h-full flex-col justify-between rounded-2xl p-4 md:p-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-heading text-xl text-[var(--text-primary)]">
                  {dict.overview.moodAndEnergy}
                </h3>
                <span className="tabular-nums text-xs font-medium text-[var(--status-success)]">
                  {activeMoodLabel} · {energyPips}/5
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {dict.overview.quickCheckIn}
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
                      className={`min-w-0 flex items-center justify-center rounded-full border px-1.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        selected
                          ? "border-amber-500/50 bg-[var(--accent-primary)] font-semibold text-[var(--accent-on-primary)] shadow-xs"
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
                <span className="text-[var(--text-muted)]">
                  {dict.overview.energyLevel}
                </span>
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  {wellness.energyPercent}%
                </span>
              </div>
              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="Energy level pips"
              >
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
        );

      case "balance_pebbles":
        return (
          <ZenPebblesCard
            dimensions={zenDimensions}
            categoryColors={categoryColors}
            language={language}
            onNavigate={onNavigate}
          />
        );

      case "time_blocking":
        return (
          <ScheduleBlocksCard
            selectedDate={planner.selectedDate}
            blocks={planner.scheduleBlocks ?? []}
            categoryColors={categoryColors}
            language={language}
            projects={planner.projects}
            goals={planner.goals}
            books={planner.books}
            onAddBlock={(b) => planner.addScheduleBlock(b)}
            onToggleBlock={(id) => planner.toggleScheduleBlock(id)}
            onDeleteBlock={(id) => planner.deleteScheduleBlock(id)}
          />
        );
    }
  };

  const promptBook = planner.books.find((b) => b.id === bookPromptId);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      {/* Layout Presets & Customizer Toggle Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
          <span>
            Layout:{" "}
            <strong className="text-[var(--text-primary)]">
              {layout.preset === "minimal_focus"
                ? "Minimal Focus"
                : layout.preset === "holistic"
                ? "Holistic Dashboard"
                : "Custom"}
            </strong>
          </span>
          <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-white/5 px-2 py-0.5 text-[10.5px]">
            {LAYOUT_PRESETS.holistic.length - layout.hidden.length} /{" "}
            {LAYOUT_PRESETS.holistic.length} widgets
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen((prev) => !prev)}
          aria-expanded={customizeOpen}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
            customizeOpen
              ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
          <span>Customize Layout</span>
        </button>
      </div>

      {customizeOpen && (
        <OverviewCustomizerPanel
          layout={layout}
          onChange={updateLayout}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {/* Dynamic Overview Widget Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {visibleOrder.map((widgetId) => (
          <div
            key={widgetId}
            draggable={customizeOpen}
            onDragStart={() => customizeOpen && setDragWidgetId(widgetId)}
            onDragOver={(e) => {
              if (customizeOpen) e.preventDefault();
            }}
            onDrop={() => {
              if (customizeOpen) handleWidgetDrop(widgetId);
            }}
            onDragEnd={() => setDragWidgetId(null)}
            className={`${WIDGET_COL_CLASS[widgetId]} transition-opacity duration-700 ${
              focusDimActive && widgetId !== "focus_timer" && widgetId !== "habit_garden"
                ? "opacity-45 hover:opacity-100"
                : "opacity-100"
            } ${
              customizeOpen
                ? "rounded-2xl ring-1 ring-dashed ring-[var(--accent-soft)]/45"
                : ""
            } ${dragWidgetId === widgetId ? "opacity-60" : ""}`}
          >
            {renderWidget(widgetId)}
          </div>
        ))}
      </div>

      {/* Focus Timer -> Bookshelf Reading Update Modal */}
      {promptBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="focus-book-prompt-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setBookPromptId(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[var(--accent-soft)]" />
                <h3
                  id="focus-book-prompt-title"
                  className="font-heading text-xl text-[var(--text-primary)]"
                >
                  Focus session complete
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookPromptId(null)}
                aria-label="Close reading progress prompt"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Update reading progress for <strong>{promptBook.title}</strong>:
            </p>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Progress</span>
                <span className="tabular-nums font-semibold text-[var(--accent-soft)]">
                  {bookPromptPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={bookPromptPct}
                onChange={(e) => setBookPromptPct(Number(e.target.value))}
                aria-label="Book progress percentage"
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookPromptId(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  planner.updateBookProgress(promptBook.id, bookPromptPct);
                  setBookPromptId(null);
                }}
                className="rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Save progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
