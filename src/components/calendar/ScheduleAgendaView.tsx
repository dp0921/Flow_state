"use client";

import { format } from "date-fns";
import { Check, Plus } from "lucide-react";
import { parseLocalDateKey } from "@/lib/date";
import { CalendarDisplayEvent } from "@/components/calendar/calendarEventTypes";

interface ScheduleAgendaViewProps {
  selectedDate: string;
  events: CalendarDisplayEvent[];
  onSelectDate: (date: string) => void;
  onQuickAdd: (date: string) => void;
  onToggleEvent: (ev: CalendarDisplayEvent) => void;
}

/**
 * Google Calendar-style Schedule (Agenda) list grouped chronologically by date.
 */
export function ScheduleAgendaView({
  selectedDate,
  events,
  onSelectDate,
  onQuickAdd,
  onToggleEvent,
}: ScheduleAgendaViewProps) {
  const monthPrefix = selectedDate.slice(0, 7);
  const monthEvents = events.filter((ev) => ev.date.startsWith(monthPrefix));
  const grouped = new Map<string, CalendarDisplayEvent[]>();
  for (const ev of monthEvents) {
    const arr = grouped.get(ev.date) ?? [];
    arr.push(ev);
    grouped.set(ev.date, arr);
  }
  const dateKeys = Array.from(grouped.keys()).sort();

  return (
    <div className="obsidian-glass overflow-hidden rounded-2xl p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            Schedule Agenda
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Chronological view of tasks, time blocks, and milestones
          </p>
        </div>
        <button
          type="button"
          onClick={() => onQuickAdd(selectedDate)}
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
          Add event
        </button>
      </div>

      {dateKeys.length === 0 ? (
        <p className="py-10 text-center text-xs text-[var(--text-muted)]">
          No events match your active filters for this month.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {dateKeys.map((dateKey) => {
            const d = parseLocalDateKey(dateKey);
            const dayEvents = grouped.get(dateKey) ?? [];
            const isSelected = dateKey === selectedDate;
            return (
              <div
                key={dateKey}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-start"
              >
                <button
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  className="flex w-36 shrink-0 items-center gap-2.5 text-left"
                >
                  <span
                    className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      isSelected
                        ? "bg-[var(--accent-primary)] text-white"
                        : "bg-white/5 text-[var(--text-primary)]"
                    }`}
                  >
                    {format(d, "d")}
                  </span>
                  <span className="text-xs font-medium uppercase text-[var(--text-muted)]">
                    {format(d, "MMM, EEE")}
                  </span>
                </button>

                <ul className="flex-1 space-y-1.5">
                  {dayEvents.map((ev) => (
                    <li key={ev.id}>
                      <button
                        type="button"
                        onClick={() => onToggleEvent(ev)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-white/[0.06]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: ev.colorHex }}
                          />
                          <span className="tabular-nums w-14 shrink-0 text-[11px] text-[var(--text-muted)]">
                            {ev.time ?? "All day"}
                          </span>
                          <span
                            className={`truncate font-medium ${
                              ev.completed
                                ? "text-[var(--text-muted)] line-through"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {ev.title}
                          </span>
                        </div>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] capitalize text-[var(--text-muted)]">
                            {ev.sourceKind}
                          </span>
                          {ev.completed && (
                            <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
