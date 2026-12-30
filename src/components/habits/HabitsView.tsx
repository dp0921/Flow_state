"use client";

import { useState } from "react";
import { Archive, Check, Plus, RotateCcw } from "lucide-react";
import { formatToolbarDate, shiftDateKey } from "@/lib/date";
import { useActivePlanner } from "@/store/PlannerContext";
import { Habit } from "@/types/planner";
import { HabitFlowerIcon } from "@/components/habits/HabitFlowerIcon";
import { HabitModal } from "@/components/habits/HabitModal";

function getHeatmapTierStyle(pct: number): string {
  if (pct <= 0) return "bg-white/[0.06] border-white/5";
  if (pct <= 33) return "bg-emerald-900/80 border-emerald-700/40";
  if (pct <= 66) return "bg-emerald-700/85 border-emerald-500/40";
  if (pct <= 99) return "bg-emerald-500/85 border-emerald-400/50";
  return "bg-[#10b981] border-emerald-300/60";
}

export function HabitsView() {
  const planner = useActivePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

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
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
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
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() =>
                        planner.toggleHabitForDate(habit.id, planner.selectedDate)
                      }
                      aria-pressed={done}
                      className="flex flex-col justify-between rounded-xl border border-white/10 p-3.5 text-left transition-transform active:scale-[0.98]"
                      style={{ backgroundColor: `var(${habit.colorToken})` }}
                    >
                      <div className="flex items-start justify-between">
                        <HabitFlowerIcon
                          colorToken={habit.colorToken}
                          size={22}
                          bloomed
                        />
                        <span
                          className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${
                            done
                              ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                              : "border-white/35 bg-transparent"
                          }`}
                        >
                          {done ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>
                      </div>
                      <div className="mt-5">
                        <p className="text-xs font-semibold text-white">
                          {habit.title}
                        </p>
                        <p className="text-[11px] text-white/75">
                          {habit.targetLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                Consistency
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Daily habits · last 84 days
              </span>
            </div>

            {/* 12 columns x 7 rows (grid-flow-col) = 84 days */}
            <div className="overflow-x-auto pb-1">
              <div
                className="grid grid-flow-col grid-rows-7 gap-1.5"
                style={{ minWidth: 300 }}
                role="grid"
                aria-label="84-day habit consistency heatmap"
              >
                {heatmapDays.map((day) => (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => planner.setSelectedDate(day.dateKey)}
                    title={`${formatToolbarDate(day.dateKey)}: ${day.doneCount}/${activeHabits.length} (${day.pct}%)`}
                    aria-label={`${formatToolbarDate(day.dateKey)} ${day.pct}% completed`}
                    className={`h-4 w-full min-w-[14px] rounded-[4px] border transition-colors ${getHeatmapTierStyle(
                      day.pct
                    )} ${
                      day.dateKey === planner.selectedDate
                        ? "ring-1 ring-[var(--accent-soft)]"
                        : ""
                    }`}
                  />
                ))}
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
