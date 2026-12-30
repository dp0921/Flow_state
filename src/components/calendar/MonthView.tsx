"use client";

import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { Task } from "@/types/planner";

interface MonthViewProps {
  selectedDate: string;
  tasks: Task[];
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthView({
  selectedDate,
  tasks,
  onSelectDate,
}: MonthViewProps) {
  const anchor = parseLocalDateKey(selectedDate);
  const monthStart = startOfMonth(anchor);
  const monthEnd = endOfMonth(anchor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let cur = gridStart;
  while (cur <= gridEnd) {
    days.push(cur);
    cur = addDays(cur, 1);
  }

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 md:p-5">
      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--text-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const key = toLocalDateKey(d);
          const inMonth = isSameMonth(d, monthStart);
          const selected = key === selectedDate;
          const count = tasks.filter((t) => t.date === key).length;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(key)}
              className={`flex min-h-[60px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors md:min-h-[78px] ${
                selected
                  ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/25 text-[var(--text-primary)]"
                  : inMonth
                  ? "border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:bg-white/5"
                  : "border-transparent bg-white/[0.02] text-[var(--text-muted)]/50 hover:bg-white/5"
              }`}
            >
              <span className="tabular-nums text-xs font-semibold">
                {format(d, "d")}
              </span>
              {count > 0 && (
                <span className="tabular-nums rounded-md bg-[var(--status-success)]/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-success)]">
                  {count} {count === 1 ? "task" : "tasks"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
