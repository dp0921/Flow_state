"use client";

import { useEffect, useState } from "react";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Plus } from "lucide-react";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { CalendarDisplayEvent } from "@/components/calendar/calendarEventTypes";

const DRAG_EVENT_MIME = "application/x-flow-state-gcal-ev";
const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

interface MonthViewProps {
  selectedDate: string;
  events: CalendarDisplayEvent[];
  onSelectDate: (date: string) => void;
  onQuickAdd: (date: string) => void;
  onToggleEvent: (ev: CalendarDisplayEvent) => void;
  onMoveEventDate: (ev: CalendarDisplayEvent, nextDate: string) => void;
}

/**
 * Full-grid Google Calendar Month view displaying inline colored event bars,
 * circular today/selected date badges, and drag-and-drop date rescheduling.
 */
export function MonthView({
  selectedDate,
  events,
  onSelectDate,
  onQuickAdd,
  onToggleEvent,
  onMoveEventDate,
}: MonthViewProps) {
  const [todayKey, setTodayKey] = useState<string | null>(null);
  const [hoverDay, setHoverDay] = useState<string | null>(null);

  useEffect(() => {
    setTodayKey(toLocalDateKey(new Date()));
  }, []);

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
    <div className="obsidian-glass overflow-hidden rounded-2xl">
      <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/75 text-center text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="border-l border-[var(--border-subtle)] py-2 first:border-l-0">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((d) => {
          const key = toLocalDateKey(d);
          const inMonth = isSameMonth(d, monthStart);
          const selected = key === selectedDate;
          const isToday = todayKey !== null && key === todayKey;
          const dayEvents = events.filter((ev) => ev.date === key);
          const visible = dayEvents.slice(0, 3);
          const overflowCount = Math.max(0, dayEvents.length - visible.length);

          return (
            <div
              key={key}
              onClick={() => onSelectDate(key)}
              onDoubleClick={() => onQuickAdd(key)}
              onDragOver={(e) => {
                e.preventDefault();
                if (hoverDay !== key) setHoverDay(key);
              }}
              onDragLeave={() => {
                if (hoverDay === key) setHoverDay(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setHoverDay(null);
                const raw = e.dataTransfer.getData(DRAG_EVENT_MIME);
                if (!raw) return;
                try {
                  const parsed = JSON.parse(raw) as CalendarDisplayEvent;
                  onMoveEventDate(parsed, key);
                } catch {
                  // Ignore malformed drop
                }
              }}
              className={`group relative flex min-h-[104px] min-w-0 cursor-pointer flex-col border-t border-l border-[var(--border-subtle)] p-1.5 text-left transition-colors first:border-l-0 md:min-h-[116px] ${
                hoverDay === key
                  ? "bg-[var(--accent-primary)]/20"
                  : selected
                  ? "bg-[var(--accent-primary)]/12"
                  : inMonth
                  ? "bg-transparent hover:bg-white/[0.03]"
                  : "bg-white/[0.015] text-[var(--text-muted)]/55"
              }`}
            >
              <div className="mb-1 flex items-center justify-between px-0.5">
                <span
                  className={`tabular-nums inline-flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-semibold ${
                    isToday
                      ? "bg-[#1a73e8] text-white"
                      : selected
                      ? "bg-[var(--accent-primary)] text-white"
                      : inMonth
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]/60"
                  }`}
                >
                  {format(d, "d")}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAdd(key);
                  }}
                  aria-label={`Add event on ${key}`}
                  className="rounded-md p-0.5 text-[var(--text-muted)] opacity-0 transition-opacity hover:bg-white/10 hover:text-[var(--text-primary)] group-hover:opacity-100"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-1">
                {visible.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    draggable={ev.sourceKind !== "goal"}
                    onDragStart={(e) => {
                      e.stopPropagation();
                      e.dataTransfer.setData(
                        DRAG_EVENT_MIME,
                        JSON.stringify(ev)
                      );
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleEvent(ev);
                    }}
                    title={`${ev.time ? `${ev.time} · ` : ""}${ev.title}`}
                    style={{
                      backgroundColor: ev.isAllDay
                        ? ev.colorHex
                        : `${ev.colorHex}26`,
                      borderLeftColor: ev.colorHex,
                    }}
                    className={`flex w-full items-center gap-1.5 truncate rounded-md border-l-2 px-1.5 py-0.5 text-left text-[10.5px] font-medium transition-opacity hover:brightness-125 ${
                      ev.isAllDay ? "text-white" : "text-[var(--text-primary)]"
                    } ${ev.completed ? "opacity-55 line-through" : ""}`}
                  >
                    {ev.time && (
                      <span className="tabular-nums shrink-0 text-[9.5px] opacity-80">
                        {ev.time}
                      </span>
                    )}
                    <span className="truncate">{ev.title}</span>
                  </button>
                ))}

                {overflowCount > 0 && (
                  <span className="block px-1.5 text-[10px] font-semibold text-[var(--text-muted)]">
                    +{overflowCount} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
