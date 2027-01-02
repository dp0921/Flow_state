"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Archive, Check, Pill, Plus, RotateCcw, SunMoon, Trash2 } from "lucide-react";
import { formatToolbarDate, shiftDateKey } from "@/lib/date";
import { getDictionary } from "@/lib/i18n";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { Habit } from "@/types/planner";
import { HabitFlowerIcon } from "@/components/habits/HabitFlowerIcon";
import { HabitModal } from "@/components/habits/HabitModal";

function getHeatmapTierStyle(pct: number): string {
  if (pct <= 0) return "bg-[var(--bg-input)] border-[var(--border-subtle)]";
  if (pct <= 33) return "bg-emerald-500/25 border-emerald-500/35";
  if (pct <= 66) return "bg-emerald-500/55 border-emerald-500/60";
  if (pct <= 99) return "bg-emerald-500/80 border-emerald-500";
  return "bg-[#10b981] border-emerald-400";
}

export function HabitsView() {
  const planner = useActivePlanner();
  const dict = getDictionary(planner.settings.language ?? "en");
  const { runWithUndo } = useUndoToast();
  const prefersReduced = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [isometric, setIsometric] = useState(true);

  const [routineTitle, setRoutineTitle] = useState("");
  const [routinePeriod, setRoutinePeriod] = useState<"morning" | "evening">("morning");
  const [routineTime, setRoutineTime] = useState("08:00");
  const [suppName, setSuppName] = useState("");
  const [suppDosage, setSuppDosage] = useState("");
  const [suppTime, setSuppTime] = useState("09:00");

  const routines = planner.routines ?? [];
  const supplements = planner.supplements ?? [];
  const morningRoutines = routines.filter((r) => r.period === "morning");
  const eveningRoutines = routines.filter((r) => r.period === "evening");

  const activeHabits = planner.habits.filter((h) => !h.archived);
  const archivedHabits = planner.habits.filter((h) => h.archived);
  const todayLog = planner.habitLogs.find((l) => l.date === planner.selectedDate);
  const completedIds = todayLog?.completedHabitIds ?? [];

  // Build 84-day rolling grid ending on selectedDate (12 columns x 7 rows)
  const totalDays = 84;
  const activeIdSet = new Set(activeHabits.map((h) => h.id));
  const denom = Math.max(1, activeHabits.length);

  const heatmapDays = Array.from({ length: totalDays }, (_, idx) => {
    const offset = -(totalDays - 1 - idx);
    const dateKey = shiftDateKey(planner.selectedDate, offset);
    const log = planner.habitLogs.find((l) => l.date === dateKey);
    const doneCount = (log?.completedHabitIds ?? []).filter((id) =>
      activeIdSet.has(id)
    ).length;
    const pct =
      activeHabits.length === 0 ? 0 : Math.round((doneCount / denom) * 100);
    return {
      dateKey,
      doneCount,
      pct,
    };
  });

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column: My garden + Consistency 84-day heatmap */}
        <div className="space-y-4 lg:col-span-7">
          <section className="obsidian-glass rounded-2xl p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                My garden
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingHabit(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {activeHabits.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No active habits. Click + Add to plant your first habit.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {activeHabits.map((habit) => {
                  const done = completedIds.includes(habit.id);
                  return (
                    <motion.button
                      key={habit.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -3, scale: 1.015 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      animate={
                        prefersReduced
                          ? undefined
                          : { rotateY: done ? [0, 12, 0] : 0 }
                      }
                      transition={SPATIAL_SPRING}
                      onClick={() =>
                        planner.toggleHabitForDate(habit.id, planner.selectedDate)
                      }
                      aria-pressed={done}
                      style={{
                        backgroundColor: `var(${habit.colorToken})`,
                        transformPerspective: 650,
                        boxShadow: done
                          ? "0 10px 22px -10px rgba(16,185,129,0.35)"
                          : "0 4px 12px -8px rgba(15,23,42,0.16)",
                      }}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left ${
                        done
                          ? "border-[var(--status-success)]/55"
                          : "border-[var(--habit-tile-border)]"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <motion.span
                          animate={
                            prefersReduced
                              ? undefined
                              : { scale: done ? 1.18 : 0.92, rotate: done ? 12 : 0 }
                          }
                          transition={TACTILE_SPRING}
                        >
                          <HabitFlowerIcon
                            colorToken={habit.colorToken}
                            size={22}
                            bloomed={done}
                          />
                        </motion.span>
                        <span
                          className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${
                            done
                              ? "border-[var(--status-success)] bg-[var(--status-success)] text-white shadow-[0_0_10px_rgba(16,185,129,0.45)]"
                              : "border-[var(--border-strong)] bg-white/10"
                          }`}
                        >
                          {done ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>
                      </div>
                      <div className="mt-5">
                        <p className="text-xs font-semibold text-[var(--habit-tile-text)]">
                          {habit.title}
                        </p>
                        <p className="text-[11px] text-[var(--habit-tile-muted)]">
                          {habit.targetLabel}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="obsidian-glass rounded-2xl p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                  {dict.habits.consistency}
                </h2>
                <span className="text-xs text-[var(--text-muted)]">
                  Daily habits · last 84 days
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsometric((prev) => !prev)}
                aria-pressed={isometric}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isometric
                    ? "border-[var(--accent-soft)]/50 bg-[var(--accent-primary)]/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-white/5 text-[var(--text-muted)]"
                }`}
              >
                {isometric ? "3D Isometric" : "Flat 2D"}
              </button>
            </div>

            {/* 12 columns x 7 rows (grid-flow-col) = 84 days — Isometric 3D extruded tiles */}
            <div
              className="overflow-x-auto py-3"
              style={
                isometric && !prefersReduced
                  ? { perspective: 760 }
                  : undefined
              }
            >
              <div
                className="mx-auto grid grid-flow-col grid-rows-7 gap-1.5 transition-transform duration-500"
                style={{
                  minWidth: 300,
                  maxWidth: isometric ? 430 : undefined,
                  transformStyle: "preserve-3d",
                  transform:
                    isometric && !prefersReduced
                      ? "rotateX(46deg) rotateZ(-14deg) translateY(-6px)"
                      : "none",
                }}
                role="grid"
                aria-label="84-day habit consistency heatmap"
              >
                {heatmapDays.map((day) => {
                  const extrudePx =
                    isometric && !prefersReduced
                      ? Math.round((day.pct / 100) * 14)
                      : 0;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onClick={() => planner.setSelectedDate(day.dateKey)}
                      title={`${formatToolbarDate(day.dateKey)}: ${day.doneCount}/${activeHabits.length} (${day.pct}%)`}
                      aria-label={`${formatToolbarDate(day.dateKey)} ${day.pct}% completed`}
                      style={{
                        transform: `translateZ(${extrudePx}px)`,
                        boxShadow:
                          extrudePx > 0
                            ? `0 ${Math.max(2, Math.round(extrudePx * 0.45))}px 0 rgba(6,78,59,0.75)`
                            : undefined,
                      }}
                      className={`h-4 w-full min-w-[14px] rounded-[4px] border transition-transform hover:scale-110 ${getHeatmapTierStyle(
                        day.pct
                      )} ${
                        day.dateKey === planner.selectedDate
                          ? "ring-2 ring-[var(--accent-soft)]"
                          : ""
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span>0%</span>
              <span className="h-3 w-3 rounded-[3px] border border-white/5 bg-white/[0.06]" />
              <span className="h-3 w-3 rounded-[3px] border border-emerald-700/40 bg-emerald-900/80" />
              <span className="h-3 w-3 rounded-[3px] border border-emerald-500/40 bg-emerald-700/85" />
              <span className="h-3 w-3 rounded-[3px] border border-emerald-400/50 bg-emerald-500/85" />
              <span className="h-3 w-3 rounded-[3px] border border-emerald-300/60 bg-[#10b981]" />
              <span>100%</span>
            </div>
          </section>
        </div>

        {/* Right Column: Manage habits */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              Manage habits
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingHabit(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)]">
            {activeHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1"
              >
                <div className="flex items-center gap-3">
                  <HabitFlowerIcon colorToken={habit.colorToken} size={22} bloomed />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {habit.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {habit.targetLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHabit(habit);
                      setModalOpen(true);
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      planner.updateHabit(habit.id, { archived: true })
                    }
                    aria-label={`Archive ${habit.title}`}
                    className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {archivedHabits.length > 0 && (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Archived ({archivedHabits.length})
              </p>
              <ul className="space-y-2">
                {archivedHabits.map((habit) => (
                  <li
                    key={habit.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                  >
                    <span className="text-[var(--text-muted)]">{habit.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        planner.updateHabit(habit.id, { archived: false })
                      }
                      className="inline-flex items-center gap-1 text-[var(--accent-soft)] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Self-Care Morning/Evening Protocols + Supplements (PDF Process 6) */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <SunMoon className="h-5 w-5 text-[var(--accent-soft)]" />
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              {dict.habits.dailyRoutines}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                { label: dict.habits.morningRoutine, list: morningRoutines },
                { label: dict.habits.eveningRoutine, list: eveningRoutines },
              ] as const
            ).map((col) => {
              const done = col.list.filter((r) =>
                r.completedDates.includes(planner.selectedDate)
              ).length;
              const pct =
                col.list.length > 0
                  ? Math.round((done / col.list.length) * 100)
                  : 0;
              return (
                <div
                  key={col.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5"
                >
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {col.label}
                    </span>
                    <span className="tabular-nums text-[11px] font-semibold text-[var(--status-success)]">
                      {pct}% ({done}/{col.list.length})
                    </span>
                  </div>

                  <ul className="space-y-1.5">
                    {col.list.map((step) => {
                      const checked = step.completedDates.includes(
                        planner.selectedDate
                      );
                      return (
                        <li
                          key={step.id}
                          className="group flex items-start justify-between gap-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              planner.toggleRoutineStepForDate(
                                step.id,
                                planner.selectedDate
                              )
                            }
                            className="flex min-w-0 flex-1 items-start gap-2 py-1 text-left"
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                checked
                                  ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                                  : "border-[var(--border-strong)]"
                              }`}
                            >
                              {checked && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span
                              className={`min-w-0 flex-1 leading-snug whitespace-normal break-words line-clamp-2 ${
                                checked
                                  ? "text-[var(--text-muted)] line-through"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {step.title}
                            </span>
                          </button>
                          <span className="tabular-nums mt-1 shrink-0 text-[10.5px] text-[var(--text-muted)]">
                            {step.time}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              runWithUndo(`Removed "${step.title}"`, () =>
                                planner.deleteRoutineStep(step.id)
                              )
                            }
                            aria-label={`Delete routine ${step.title}`}
                            className="mt-1 shrink-0 rounded p-0.5 text-[var(--text-muted)] opacity-50 hover:text-rose-300 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!routineTitle.trim()) return;
              planner.addRoutineStep({
                period: routinePeriod,
                title: routineTitle.trim(),
                time: routineTime || "08:00",
              });
              setRoutineTitle("");
            }}
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <select
              value={routinePeriod}
              onChange={(e) =>
                setRoutinePeriod(e.target.value as "morning" | "evening")
              }
              aria-label="Routine time of day"
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
            >
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
            </select>
            <input
              type="time"
              value={routineTime}
              onChange={(e) => setRoutineTime(e.target.value)}
              className="tabular-nums rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={routineTitle}
              onChange={(e) => setRoutineTitle(e.target.value)}
              placeholder="+ Add routine step..."
              className="min-w-[150px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <Pill className="h-5 w-5 text-[var(--accent-soft)]" />
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              {dict.habits.supplements}
            </h2>
          </div>

          <ul className="space-y-2">
            {supplements.map((sup) => {
              const taken = sup.takenDates.includes(planner.selectedDate);
              return (
                <li
                  key={sup.id}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      planner.toggleSupplementForDate(
                        sup.id,
                        planner.selectedDate
                      )
                    }
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        taken
                          ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                          : "border-[var(--border-strong)]"
                      }`}
                    >
                      {taken && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate font-medium ${
                          taken
                            ? "text-[var(--text-muted)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {sup.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {sup.dosage} · {sup.time}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runWithUndo(`Removed "${sup.name}"`, () =>
                        planner.deleteSupplement(sup.id)
                      )
                    }
                    aria-label={`Delete supplement ${sup.name}`}
                    className="rounded p-1 text-[var(--text-muted)] opacity-50 hover:text-rose-300 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!suppName.trim()) return;
              planner.addSupplement({
                name: suppName.trim(),
                dosage: suppDosage.trim() || "1 dose",
                time: suppTime || "09:00",
              });
              setSuppName("");
              setSuppDosage("");
            }}
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <input
              type="text"
              value={suppName}
              onChange={(e) => setSuppName(e.target.value)}
              placeholder="+ Supplement..."
              className="min-w-[110px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={suppDosage}
              onChange={(e) => setSuppDosage(e.target.value)}
              placeholder="Dosage"
              className="w-24 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <input
              type="time"
              value={suppTime}
              onChange={(e) => setSuppTime(e.target.value)}
              className="tabular-nums rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </section>
      </div>

      <HabitModal
        open={modalOpen}
        habit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={(data) => {
          if (editingHabit) {
            planner.updateHabit(editingHabit.id, data);
          } else {
            planner.addHabit(data);
          }
        }}
        onToggleArchive={(h) =>
          planner.updateHabit(h.id, { archived: !h.archived })
        }
      />
    </div>
  );
}
