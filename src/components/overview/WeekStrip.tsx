"use client";

import { addDays, format, startOfWeek } from "date-fns";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";

interface WeekStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function WeekStrip({ selectedDate, onSelectDate }: WeekStripProps) {
  const anchor = parseLocalDateKey(selectedDate);
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(monday, idx);
    return {
      key: toLocalDateKey(d),
      label: format(d, "EEE d"),
    };
  });

  return (
    <div
      className="grid grid-cols-7 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5"
      role="tablist"
      aria-label="Week days"
    >
      {days.map((d) => {
        const active = d.key === selectedDate;
        return (
          <button
            key={d.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectDate(d.key)}
            className={`rounded-xl py-2 text-center text-xs font-medium transition-colors ${
              active
                ? "bg-white/12 text-[var(--text-primary)] ring-1 ring-white/15"
                : "text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-secondary)]"
            }`}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}
