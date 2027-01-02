"use client";

import { useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { motion, useReducedMotion } from "motion/react";
import { Check, Plus, Trash2 } from "lucide-react";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { Task } from "@/types/planner";
import {
  BacklogItem,
  DRAG_BACKLOG_MIME,
} from "@/components/schedule/MilestonesBacklogDrawer";

const DRAG_TASK_MIME = "application/x-flow-state-task";

interface WeekViewProps {
  selectedDate: string;
  tasks: Task[];
  onSelectDate: (date: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onQuickAdd: (date: string) => void;
  onMoveTask?: (taskId: string, nextDate: string) => void;
  onDropBacklogItem?: (date: string, item: BacklogItem) => void;
}

export function WeekView({
  selectedDate,
  tasks,
  onSelectDate,
  onToggleTask,
  onDeleteTask,
  onQuickAdd,
  onMoveTask,
  onDropBacklogItem,
}: WeekViewProps) {
  const prefersReduced = useReducedMotion();
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [hoverDayKey, setHoverDayKey] = useState<string | null>(null);
  const anchor = parseLocalDateKey(selectedDate);
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    return {
      key: toLocalDateKey(d),
      label: format(d, "EEE d"),
    };
  });

  const dailyTasks = tasks
    .filter((t) => t.date === selectedDate)
    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
  const completedCount = dailyTasks.filter((t) => t.completed).length;
  const pct =
    dailyTasks.length === 0
      ? 0
      : Math.round((completedCount / dailyTasks.length) * 100);

  return (
    <div className="space-y-4">
      {/* 7-column week board (scrolls cleanly on mobile if needed, stacks on narrow screens) */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-7">
        {days.map((day) => {
          const dayTasks = tasks
            .filter((t) => t.date === day.key)
            .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
          const isToday = day.key === selectedDate;
          const isDropTarget = hoverDayKey === day.key && dragTaskId !== null;

          return (
            <motion.div
              key={day.key}
              layout={!prefersReduced}
              transition={SPATIAL_SPRING}
              onDragOver={(e) => {
                e.preventDefault();
                if (hoverDayKey !== day.key) setHoverDayKey(day.key);
              }}
              onDragLeave={() => {
                if (hoverDayKey === day.key) setHoverDayKey(null);
              }}
              onDrop={(e) => {
                setHoverDayKey(null);
                const movedTaskId = e.dataTransfer.getData(DRAG_TASK_MIME);
                if (movedTaskId && onMoveTask) {
                  onMoveTask(movedTaskId, day.key);
                  setDragTaskId(null);
                  return;
                }
                if (!onDropBacklogItem) return;
                const raw = e.dataTransfer.getData(DRAG_BACKLOG_MIME);
                if (!raw) return;
                try {
                  const item = JSON.parse(raw) as BacklogItem;
                  onDropBacklogItem(day.key, item);
                } catch {
                  // Ignore invalid drop payload
                }
              }}
              className={`obsidian-glass flex min-h-[140px] min-w-0 flex-col justify-between rounded-2xl p-3 transition-all md:min-h-[250px] ${
                isDropTarget
                  ? "ring-2 ring-[var(--accent-soft)] shadow-[0_18px_36px_-10px_rgba(217,142,74,0.45)] -translate-y-1"
                  : isToday
                  ? "ring-1 ring-[var(--accent-soft)]/55 bg-[var(--accent-primary)]/18"
                  : ""
              }`}
            >
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectDate(day.key)}
                  className={`mb-2.5 w-full text-center text-xs font-semibold ${
                    isToday
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {day.label}
                </button>

                <ul className="space-y-1.5">
                  {dayTasks.map((t) => {
                    const isDragged = dragTaskId === t.id;
                    const tooltip = `${t.time ? `${t.time} · ` : ""}${t.title}${
                      t.category ? ` (${t.category})` : ""
                    }`;
                    return (
                      <li key={t.id} className="min-w-0">
                        <motion.button
                          type="button"
                          draggable
                          layout={!prefersReduced}
                          whileHover={
                            prefersReduced ? undefined : { y: -2, scale: 1.02 }
                          }
                          whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                          transition={SPATIAL_SPRING}
                          onDragStart={(e) => {
                            const ev = e as unknown as React.DragEvent<HTMLButtonElement>;
                            ev.dataTransfer?.setData(DRAG_TASK_MIME, t.id);
                            setDragTaskId(t.id);
                          }}
                          onDragEnd={() => {
                            setDragTaskId(null);
                            setHoverDayKey(null);
                          }}
                          onClick={() => onToggleTask(t.id)}
                          title={tooltip}
                          className={`w-full min-w-0 whitespace-normal break-words rounded-xl border px-2.5 py-2 text-left text-[11.5px] leading-snug transition-shadow ${
                            isDragged
                              ? "rotate-2 scale-105 opacity-75 shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
                              : ""
                          } ${
                            t.completed
                              ? "border-[var(--status-success)]/30 bg-[var(--status-success)]/12 text-[var(--text-muted)] line-through"
                              : "border-white/12 border-t-white/20 bg-white/[0.06] text-[var(--text-primary)] hover:bg-white/12"
                          }`}
                        >
                          {t.time && (
                            <span className="tabular-nums block text-[10px] font-medium text-[var(--accent-soft)]">
                              {t.time}
                            </span>
                          )}
                          <span className="block break-words font-medium [overflow-wrap:anywhere]">
                            {t.title}
                          </span>
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onQuickAdd(day.key)}
                aria-label={`Add task for ${day.label}`}
                className="mt-3 flex w-full items-center justify-center rounded-xl py-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Daily plan checklist + progress bar */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            Daily plan
          </h3>
          <span className="tabular-nums text-xs text-[var(--text-muted)]">
            {completedCount} / {dailyTasks.length} completed ({pct}%)
          </span>
        </div>

        <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {dailyTasks.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No tasks scheduled for this day.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {dailyTasks.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(t.id)}
                  className="flex items-center gap-2 text-left"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      t.completed
                        ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                        : "border-white/30"
                    }`}
                  >
                    {t.completed ? <Check className="h-2.5 w-2.5" /> : null}
                  </span>
                  <span
                    className={
                      t.completed
                        ? "line-through text-[var(--text-muted)]"
                        : "text-[var(--text-primary)]"
                    }
                  >
                    {t.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(t.id)}
                  aria-label={`Delete ${t.title}`}
                  className="ml-1 text-[var(--text-muted)] hover:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
