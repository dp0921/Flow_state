"use client";

import { useState } from "react";
import { addMonths, format } from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner } from "@/store/PlannerContext";
import { MonthView } from "@/components/calendar/MonthView";
import { WeekView } from "@/components/calendar/WeekView";
import {
  BacklogItem,
  MilestonesBacklogDrawer,
} from "@/components/schedule/MilestonesBacklogDrawer";

interface CalendarViewProps {
  onQuickAddTask: (date: string) => void;
}

export function CalendarView({ onQuickAddTask }: CalendarViewProps) {
  const planner = useActivePlanner();
  const { setActiveYear } = useActiveYear();
  const { googleCalendarConnected, setCalendarModalOpen } = useCloudSync();
  const [mode, setMode] = useState<"week" | "month">("week");

  const anchor = parseLocalDateKey(planner.selectedDate);
  const monthLabel = format(anchor, "MMMM yyyy");

  const shiftMonth = (delta: number) => {
    const next = addMonths(anchor, delta);
    planner.setSelectedDate(toLocalDateKey(next));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-1.5 text-[var(--text-secondary)] hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="font-heading min-w-[140px] text-center text-2xl text-[var(--text-primary)]">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-1.5 text-[var(--text-secondary)] hover:bg-white/10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setActiveYear(now.getFullYear());
              planner.setSelectedDate(toLocalDateKey(now));
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCalendarModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            <span>
              {googleCalendarConnected
                ? "Google Calendar · Connected"
                : "Connect Google Calendar"}
            </span>
          </button>

          <div
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1"
            role="group"
            aria-label="Calendar view mode"
          >
            <button
              type="button"
              onClick={() => setMode("week")}
              aria-pressed={mode === "week"}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === "week"
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setMode("month")}
              aria-pressed={mode === "month"}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === "month"
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Month
            </button>
          </div>
        </div>
      </div>

      {mode === "week" ? (
        <>
          <WeekView
            selectedDate={planner.selectedDate}
            tasks={planner.tasks}
            onSelectDate={planner.setSelectedDate}
            onToggleTask={planner.toggleTask}
            onDeleteTask={planner.deleteTask}
            onQuickAdd={onQuickAddTask}
            onMoveTask={(taskId, nextDate) =>
              planner.updateTask(taskId, { date: nextDate })
            }
            onDropBacklogItem={(dateKey, item: BacklogItem) =>
              planner.addTask({
                title: item.title,
                date: dateKey,
                time: "15:00",
                completed: false,
                category: item.category,
                priority: 2,
              })
            }
          />
          <MilestonesBacklogDrawer
            projects={planner.projects}
            goals={planner.goals}
            books={planner.books}
            actionLabel="Add to day"
            onPlaceItem={(item) =>
              planner.addTask({
                title: item.title,
                date: planner.selectedDate,
                time: "15:00",
                completed: false,
                category: item.category,
                priority: 2,
              })
            }
          />
        </>
      ) : (
        <MonthView
          selectedDate={planner.selectedDate}
          tasks={planner.tasks}
          onSelectDate={planner.setSelectedDate}
        />
      )}
    </div>
  );
}
