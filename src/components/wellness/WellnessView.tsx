"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Dumbbell, Plus, Trash2 } from "lucide-react";
import { formatToolbarDate, shiftDateKey } from "@/lib/date";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import { GlassCard } from "@/components/ui/SpatialPrimitives";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { MoodLevel } from "@/types/planner";
import { BreatheCard } from "@/components/wellness/BreatheCard";
import { SleepWidget } from "@/components/wellness/SleepWidget";
import { WaterWidget } from "@/components/wellness/WaterWidget";

const MOOD_OPTIONS: { value: MoodLevel; emoji: string; label: string }[] = [
  { value: 1, emoji: "😢", label: "Low" },
  { value: 2, emoji: "😴", label: "Tired" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
];

export function WellnessView() {
  const planner = useActivePlanner();
  const { runWithUndo } = useUndoToast();
  const prefersReduced = useReducedMotion();

  const [workoutTitle, setWorkoutTitle] = useState("");
  const [workoutMinutes, setWorkoutMinutes] = useState("30");
  const [workoutTime, setWorkoutTime] = useState("08:00");

  const day = planner.wellnessDays.find((w) => w.date === planner.selectedDate) ?? {
    date: planner.selectedDate,
    waterGlasses: 0,
    sleepHours: 7.5,
    mood: 4 as MoodLevel,
    energyPercent: 75,
  };

  const workouts = [...(planner.workouts ?? [])].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  // Weekly active minutes ending selectedDate
  const weekStart = shiftDateKey(planner.selectedDate, -6);
  const weekWorkouts = workouts.filter(
    (w) => w.date >= weekStart && w.date <= planner.selectedDate
  );
  const weeklyMinutes = weekWorkouts
    .filter((w) => w.completed)
    .reduce((sum, w) => sum + w.minutes, 0);

  // 6 rolling weeks for bar chart
  const weeklyBars = Array.from({ length: 6 }, (_, i) => {
    const end = shiftDateKey(planner.selectedDate, -(5 - i) * 7);
    const start = shiftDateKey(end, -6);
    const count = workouts.filter(
      (w) => w.completed && w.date >= start && w.date <= end
    ).length;
    return {
      label: formatToolbarDate(end).split(" ").slice(0, 2).join(" "),
      count,
    };
  });
  const maxBar = Math.max(4, ...weeklyBars.map((b) => b.count));

  const handleAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const title = workoutTitle.trim();
    const mins = Math.max(5, Number(workoutMinutes) || 30);
    if (!title) return;
    planner.addWorkout({
      date: planner.selectedDate,
      title,
      minutes: mins,
      time: workoutTime || "08:00",
      completed: true,
    });
    setWorkoutTitle("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <WaterWidget
          glasses={day.waterGlasses}
          goal={planner.settings.dailyWaterGoal}
          unit={planner.settings.waterUnit}
          onChangeGlasses={(next) =>
            planner.setWaterGlasses(planner.selectedDate, next)
          }
        />

        <SleepWidget
          sleepHours={day.sleepHours}
          onChangeHours={(next) =>
            planner.setSleepHours(planner.selectedDate, next)
          }
          historyDays={Array.from({ length: 7 }, (_, i) => {
            const dateKey = shiftDateKey(planner.selectedDate, -(6 - i));
            const row = planner.wellnessDays.find((w) => w.date === dateKey);
            return {
              date: dateKey,
              hours:
                row?.sleepHours ??
                (dateKey === planner.selectedDate ? day.sleepHours : 0),
            };
          })}
          onOpenBreathe={() => {
            document
              .getElementById("breathe-sanctuary-anchor")
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        />

        <div id="breathe-sanctuary-anchor" className="h-full">
          <BreatheCard />
        </div>

        <GlassCard className="h-full p-4 md:p-5">
          <div className="flex h-full flex-col justify-between">
            <div>
              <h3 className="font-heading text-xl text-[var(--text-primary)]">
                How do you feel?
              </h3>
              <div
                className="mt-4 grid grid-cols-5 gap-2"
                role="group"
                aria-label="Mood selector"
              >
                {MOOD_OPTIONS.map((opt) => {
                  const selected = day.mood === opt.value;
                  return (
                    <motion.button
                      key={opt.value}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -4, scale: 1.06 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                      transition={TACTILE_SPRING}
                      onClick={() => planner.setMood(planner.selectedDate, opt.value)}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-3 transition-shadow ${
                        selected
                          ? "border-[var(--accent-soft)]/70 bg-gradient-to-b from-white/18 to-white/5 text-[var(--text-primary)] shadow-[0_8px_20px_-6px_rgba(217,142,74,0.45),inset_0_1px_0_rgba(255,255,255,0.3)]"
                          : "border-transparent bg-white/[0.03] text-[var(--text-muted)] hover:bg-white/8 hover:text-[var(--text-secondary)]"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-xl leading-none transition-transform ${
                          selected
                            ? "bg-gradient-to-br from-amber-200/35 via-white/15 to-indigo-500/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.35),0_4px_12px_rgba(0,0,0,0.3)]"
                            : "bg-white/[0.05]"
                        }`}
                        aria-hidden="true"
                      >
                        {opt.emoji}
                      </span>
                      <span className="text-[11px] font-medium">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <label
                  htmlFor="energy-slider"
                  className="font-medium text-[var(--text-secondary)]"
                >
                  Energy ·{" "}
                  <span className="tabular-nums text-[var(--text-primary)]">
                    {day.energyPercent}%
                  </span>
                </label>
              </div>
              <input
                id="energy-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={day.energyPercent}
                onChange={(e) =>
                  planner.setEnergyPercent(
                    planner.selectedDate,
                    Number(e.target.value)
                  )
                }
                className="h-2 w-full cursor-pointer accent-[var(--accent-soft)]"
              />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Fitness & Movement Tracker (PDF Process 7) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-[var(--accent-soft)]" />
              <h3 className="font-heading text-2xl text-[var(--text-primary)]">
                Fitness & Workouts
              </h3>
            </div>
            <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--status-success)]">
              {weeklyMinutes} mins last 7d
            </span>
          </div>

          <form
            onSubmit={handleAddWorkout}
            className="mb-4 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={workoutTitle}
              onChange={(e) => setWorkoutTitle(e.target.value)}
              placeholder="+ Log workout (e.g. Morning yoga, Easy run)..."
              className="min-w-[160px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="number"
              min={5}
              max={300}
              value={workoutMinutes}
              onChange={(e) => setWorkoutMinutes(e.target.value)}
              aria-label="Workout minutes"
              className="tabular-nums w-20 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="time"
              value={workoutTime}
              onChange={(e) => setWorkoutTime(e.target.value)}
              className="tabular-nums rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Log
            </button>
          </form>

          <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {workouts.map((wk) => (
              <li
                key={wk.id}
                className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => planner.toggleWorkout(wk.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      wk.completed
                        ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                        : "border-[var(--border-strong)]"
                    }`}
                  >
                    {wk.completed && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                    {formatToolbarDate(wk.date)}
                  </span>
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {wk.title}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {wk.minutes} min
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runWithUndo(`Removed workout "${wk.title}"`, () =>
                        planner.deleteWorkout(wk.id)
                      )
                    }
                    aria-label={`Delete workout ${wk.title}`}
                    className="rounded p-1 text-[var(--text-muted)] opacity-50 hover:text-rose-300 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div>
            <h3 className="font-heading text-2xl text-[var(--text-primary)]">
              Workouts per week
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Completed sessions over the last 6 weeks.
            </p>
          </div>

          <div className="mt-6 flex h-44 items-end justify-between gap-2 pt-4">
            {weeklyBars.map((bar, idx) => {
              const heightPct = Math.round((bar.count / maxBar) * 100);
              return (
                <div
                  key={bar.label}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="tabular-nums text-[11px] font-semibold text-[var(--text-primary)]">
                    {bar.count}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-xl bg-white/[0.04] p-1.5 shadow-[inset_0_1px_4px_rgba(0,0,0,0.35)]">
                    <motion.div
                      initial={prefersReduced ? false : { height: "8%" }}
                      animate={{
                        height: `${Math.max(bar.count > 0 ? 18 : 6, heightPct)}%`,
                      }}
                      transition={{
                        ...SPATIAL_SPRING,
                        delay: prefersReduced ? 0 : idx * 0.05,
                      }}
                      className="relative w-full rounded-t-full rounded-b-md"
                      style={{
                        opacity: bar.count > 0 ? 1 : 0.3,
                        background:
                          bar.count > 0
                            ? "linear-gradient(90deg, #047857 0%, #34d399 35%, #10b981 65%, #065f46 100%)"
                            : "linear-gradient(90deg, rgba(148,163,184,0.2), rgba(255,255,255,0.25), rgba(148,163,184,0.2))",
                        boxShadow:
                          bar.count > 0
                            ? "0 0 12px rgba(16,185,129,0.28), inset 0 2px 3px rgba(255,255,255,0.38)"
                            : undefined,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="block h-1.5 w-full rounded-full bg-white/35"
                      />
                    </motion.div>
                  </div>
                  <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
