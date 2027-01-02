"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { Check, Clock, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { CalendarDisplayEvent } from "@/components/calendar/calendarEventTypes";

const HOUR_HEIGHT = 52;
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const DRAG_EVENT_MIME = "application/x-flow-state-gcal-ev";

function formatHourLabel(hour: number): string {
  if (hour === 0) return "";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function timeToMinutes(timeStr?: string): number {
  if (!timeStr) return 9 * 60;
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!m) return 9 * 60;
  return Number(m[1]) * 60 + Number(m[2]);
}

function formatTimeRange(timeStr: string, durationMinutes: number): string {
  const startMin = timeToMinutes(timeStr);
  const endMin = Math.min(23 * 60 + 59, startMin + Math.max(15, durationMinutes));
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(
      mins % 60
    ).padStart(2, "0")}`;
  return `${fmt(startMin)} – ${fmt(endMin)}`;
}

interface TimeGridViewProps {
  mode: "day" | "week";
  selectedDate: string;
  events: CalendarDisplayEvent[];
  onSelectDate: (date: string) => void;
  onQuickAdd: (date: string, startTime?: string, endTime?: string) => void;
  onEditEvent: (ev: CalendarDisplayEvent) => void;
  onToggleEvent: (ev: CalendarDisplayEvent) => void;
  onUpdateEventSchedule: (
    ev: CalendarDisplayEvent,
    nextDate: string,
    nextTime?: string
  ) => void;
  onDeleteEvent: (ev: CalendarDisplayEvent) => void;
}

/**
 * Google Calendar-style 24-hour Day & Week Time Grid with drag-to-create time
 * range selection, live current-time hairline, drag-to-reschedule, and event popover.
 */
export function TimeGridView({
  mode,
  selectedDate,
  events,
  onSelectDate,
  onQuickAdd,
  onEditEvent,
  onToggleEvent,
  onUpdateEventSchedule,
  onDeleteEvent,
}: TimeGridViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [todayKey, setTodayKey] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const [activePopover, setActivePopover] = useState<CalendarDisplayEvent | null>(
    null
  );
  const [hoverSlot, setHoverSlot] = useState<string | null>(null);
  const [dragRange, setDragRange] = useState<{
    dateKey: string;
    startHour: number;
    endHour: number;
  } | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTodayKey(toLocalDateKey(now));
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    };
    updateClock();
    const id = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 7 * HOUR_HEIGHT - 16;
    }
  }, [mode]);

  const anchor = parseLocalDateKey(selectedDate);
  const days = useMemo(() => {
    if (mode === "day") {
      return [
        {
          key: selectedDate,
          weekday: format(anchor, "EEE").toUpperCase(),
          dayNum: format(anchor, "d"),
        },
      ];
    }
    const monday = startOfWeek(anchor, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(monday, i);
      return {
        key: toLocalDateKey(d),
        weekday: format(d, "EEE").toUpperCase(),
        dayNum: format(d, "d"),
      };
    });
  }, [anchor, mode, selectedDate]);

  const handleDropSlot = (
    e: React.DragEvent,
    targetDate: string,
    hour?: number
  ) => {
    e.preventDefault();
    setHoverSlot(null);
    const raw = e.dataTransfer.getData(DRAG_EVENT_MIME);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as CalendarDisplayEvent;
      const nextTime =
        hour !== undefined
          ? `${String(hour).padStart(2, "0")}:00`
          : parsed.time;
      onUpdateEventSchedule(parsed, targetDate, nextTime);
    } catch {
      // Ignore malformed drag payload
    }
  };

  const commitDragRange = () => {
    if (!dragRange) return;
    const minH = Math.min(dragRange.startHour, dragRange.endHour);
    const maxH = Math.min(
      23,
      Math.max(dragRange.startHour, dragRange.endHour) + 1
    );
    const startStr = `${String(minH).padStart(2, "0")}:00`;
    const endStr = `${String(maxH).padStart(2, "0")}:00`;
    const dateKey = dragRange.dateKey;
    setDragRange(null);
    onQuickAdd(dateKey, startStr, endStr);
  };

  return (
    <div
      className="obsidian-glass relative flex flex-col overflow-hidden rounded-2xl"
      onPointerUp={() => {
        if (dragRange) commitDragRange();
      }}
    >
      {/* Sticky Google Calendar Day Header Row */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/85">
        <div
          className={`grid ${
            mode === "day"
              ? "grid-cols-[56px_minmax(0,1fr)]"
              : "grid-cols-[56px_repeat(7,minmax(0,1fr))]"
          }`}
        >
          <div className="flex items-end justify-center pb-2 text-[10px] font-medium text-[var(--text-muted)]">
            GMT
          </div>
          {days.map((day) => {
            const isSelected = day.key === selectedDate;
            const isToday = todayKey !== null && day.key === todayKey;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => onSelectDate(day.key)}
                className="flex flex-col items-center justify-center border-l border-[var(--border-subtle)] py-2 transition-colors hover:bg-white/[0.03]"
              >
                <span
                  className={`text-[10px] font-semibold tracking-wider ${
                    isToday
                      ? "text-[var(--cobalt-primary)]"
                      : isSelected
                      ? "text-[var(--accent-soft)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {day.weekday}
                </span>
                <span
                  className={`tabular-nums mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    isToday
                      ? "bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.4)]"
                      : isSelected
                      ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "text-[var(--text-primary)]"
                  }`}
                >
                  {day.dayNum}
                </span>
              </button>
            );
          })}
        </div>

        {/* All-Day & Milestones Strip */}
        <div
          className={`grid border-t border-[var(--border-subtle)] ${
            mode === "day"
              ? "grid-cols-[56px_minmax(0,1fr)]"
              : "grid-cols-[56px_repeat(7,minmax(0,1fr))]"
          }`}
        >
          <div className="flex items-center justify-center py-1.5 text-[9.5px] font-medium text-[var(--text-muted)]">
            All-day
          </div>
          {days.map((day) => {
            const allDayEvents = events.filter(
              (ev) => ev.date === day.key && ev.isAllDay
            );
            return (
              <div
                key={`allday-${day.key}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropSlot(e, day.key)}
                className="min-h-[28px] space-y-1 border-l border-[var(--border-subtle)] p-1"
              >
                {allDayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    draggable={ev.sourceKind !== "goal"}
                    onDragStart={(e) =>
                      e.dataTransfer.setData(DRAG_EVENT_MIME, JSON.stringify(ev))
                    }
                    onClick={() => setActivePopover(ev)}
                    title={ev.title}
                    style={{ backgroundColor: ev.colorHex }}
                    className={`block w-full truncate rounded-md px-2 py-0.5 text-left text-[10.5px] font-medium text-white shadow-xs ${
                      ev.completed ? "opacity-60 line-through" : ""
                    }`}
                  >
                    {ev.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable 24-Hour Time Grid */}
      <div
        ref={scrollRef}
        className="relative h-[540px] select-none overflow-y-auto overflow-x-auto bg-[var(--bg-card)]/45"
      >
        <div
          className={`relative grid min-w-[340px] ${
            mode === "day"
              ? "grid-cols-[56px_minmax(0,1fr)]"
              : "grid-cols-[56px_repeat(7,minmax(95px,1fr))]"
          }`}
          style={{ height: 24 * HOUR_HEIGHT }}
        >
          {/* Left Time Gutter */}
          <div className="relative select-none">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: HOUR_HEIGHT }}
                className="relative pr-2 text-right"
              >
                <span className="tabular-nums relative -top-2 text-[10px] font-medium text-[var(--text-muted)]">
                  {formatHourLabel(h)}
                </span>
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {days.map((day) => {
            const timedEvents = events.filter(
              (ev) => ev.date === day.key && !ev.isAllDay
            );
            const isTodayCol = todayKey !== null && day.key === todayKey;

            const activeDragForDay =
              dragRange && dragRange.dateKey === day.key
                ? {
                    minH: Math.min(dragRange.startHour, dragRange.endHour),
                    maxH: Math.min(
                      23,
                      Math.max(dragRange.startHour, dragRange.endHour) + 1
                    ),
                  }
                : null;

            return (
              <div
                key={`col-${day.key}`}
                className="relative border-l border-[var(--border-subtle)]"
              >
                {/* Drag-to-Create Selection Preview Ghost */}
                {activeDragForDay && (
                  <div
                    aria-hidden="true"
                    style={{
                      top: activeDragForDay.minH * HOUR_HEIGHT + 1,
                      height:
                        (activeDragForDay.maxH - activeDragForDay.minH) *
                          HOUR_HEIGHT -
                        2,
                    }}
                    className="pointer-events-none absolute right-1 left-1 z-30 rounded-lg border border-[#1a73e8] bg-[#1a73e8]/30 px-2 py-1 text-[10.5px] font-semibold text-white shadow-lg"
                  >
                    New event ·{" "}
                    {`${String(activeDragForDay.minH).padStart(2, "0")}:00 – ${String(
                      activeDragForDay.maxH
                    ).padStart(2, "0")}:00`}
                  </div>
                )}

                {/* Hourly Interactive Grid Slots (Click or Vertical Drag to Create) */}
                {HOURS.map((h) => {
                  const slotKey = `${day.key}-${h}`;
                  const isHovered = hoverSlot === slotKey;
                  const hourStr = `${String(h).padStart(2, "0")}:00`;
                  return (
                    <div
                      key={h}
                      role="button"
                      tabIndex={0}
                      aria-label={`Add event on ${day.key} at ${hourStr}`}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        setDragRange({
                          dateKey: day.key,
                          startHour: h,
                          endHour: h,
                        });
                      }}
                      onPointerEnter={() => {
                        if (dragRange && dragRange.dateKey === day.key) {
                          setDragRange({ ...dragRange, endHour: h });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onQuickAdd(
                            day.key,
                            hourStr,
                            `${String(Math.min(23, h + 1)).padStart(2, "0")}:00`
                          );
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (hoverSlot !== slotKey) setHoverSlot(slotKey);
                      }}
                      onDragLeave={() => {
                        if (hoverSlot === slotKey) setHoverSlot(null);
                      }}
                      onDrop={(e) => handleDropSlot(e, day.key, h)}
                      style={{ height: HOUR_HEIGHT }}
                      className={`group relative cursor-crosshair border-b border-[var(--border-subtle)]/75 transition-colors hover:bg-white/[0.04] ${
                        isHovered ? "bg-[var(--accent-primary)]/20" : ""
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0 left-0 top-1/2 border-t border-dashed border-[var(--border-subtle)]/40"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 right-1 opacity-0 transition-opacity group-hover:opacity-60"
                      >
                        <Plus className="h-3 w-3 text-[var(--accent-soft)]" />
                      </span>
                    </div>
                  );
                })}

                {/* Live Current-Time Red Hairline Indicator */}
                {isTodayCol && nowMinutes !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 left-0 z-20 flex items-center"
                    style={{ top: (nowMinutes / 60) * HOUR_HEIGHT }}
                  >
                    <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]" />
                    <span className="h-[2px] flex-1 bg-rose-500" />
                  </div>
                )}

                {/* Positioned Timed Event Chips */}
                {timedEvents.map((ev, idx) => {
                  const startMin = timeToMinutes(ev.time);
                  const topPx = (startMin / 60) * HOUR_HEIGHT + 1;
                  const heightPx = Math.max(
                    28,
                    Math.round((ev.durationMinutes / 60) * HOUR_HEIGHT) - 2
                  );
                  const overlaps = timedEvents.filter(
                    (other) =>
                      Math.abs(timeToMinutes(other.time) - startMin) < 35
                  );
                  const overlapIdx = overlaps.findIndex((o) => o.id === ev.id);
                  const widthPct =
                    overlaps.length > 1 ? 100 / overlaps.length : 100;
                  const leftPct =
                    overlaps.length > 1 ? overlapIdx * widthPct : 0;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      draggable={ev.sourceKind !== "goal"}
                      onPointerDown={(e) => e.stopPropagation()}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        e.dataTransfer.setData(
                          DRAG_EVENT_MIME,
                          JSON.stringify(ev)
                        );
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePopover(ev);
                      }}
                      title={`${ev.time ?? ""} · ${ev.title} (${ev.category})`}
                      style={{
                        top: topPx,
                        height: heightPx,
                        left: `calc(${leftPct}% + 3px)`,
                        width: `calc(${widthPct}% - 6px)`,
                        borderColor: `${ev.colorHex}55`,
                        borderLeftColor: ev.colorHex,
                        backgroundColor: `${ev.colorHex}22`,
                        zIndex: 10 + idx,
                      }}
                      className={`absolute flex flex-col justify-start overflow-hidden rounded-2xl border border-l-[3.5px] px-2.5 py-1 text-left backdrop-blur-xs transition-all hover:shadow-md ${
                        ev.completed ? "opacity-55" : ""
                      }`}
                    >
                      <span
                        className={`block w-full truncate text-[11px] font-semibold leading-tight text-[var(--text-primary)] ${
                          ev.completed ? "line-through" : ""
                        }`}
                      >
                        {ev.title}
                      </span>
                      {ev.time && heightPx >= 34 && (
                        <span className="tabular-nums mt-0.5 block truncate text-[10px] text-[var(--text-secondary)]">
                          {formatTimeRange(ev.time, ev.durationMinutes)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Google Calendar-style Floating Event Inspector Popover */}
      {activePopover && (
        <div
          role="dialog"
          aria-label="Event details"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setActivePopover(null)}
          />
          <div className="obsidian-glass relative z-10 w-full max-w-sm rounded-2xl p-5 shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-1.5 h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: activePopover.colorHex }}
                />
                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {activePopover.title}
                  </h3>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Clock className="h-3 w-3" />
                    <span>
                      {activePopover.date}
                      {activePopover.time
                        ? ` · ${formatTimeRange(
                            activePopover.time,
                            activePopover.durationMinutes
                          )}`
                        : " · All day"}
                    </span>
                  </p>
                  {activePopover.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <MapPin className="h-3 w-3 shrink-0 text-[var(--accent-soft)]" />
                      <span className="truncate">{activePopover.location}</span>
                    </p>
                  )}
                  {activePopover.description && (
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      {activePopover.description}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="Close event details"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activePopover.sourceKind !== "goal" && (
              <div className="mb-4 grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[var(--text-muted)]">
                  Date
                  <input
                    type="date"
                    value={activePopover.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      if (!nextDate) return;
                      onUpdateEventSchedule(
                        activePopover,
                        nextDate,
                        activePopover.time
                      );
                      setActivePopover({ ...activePopover, date: nextDate });
                    }}
                    className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                </label>
                <label className="text-[11px] text-[var(--text-muted)]">
                  Time
                  <input
                    type="time"
                    value={activePopover.time ?? "09:00"}
                    onChange={(e) => {
                      const nextTime = e.target.value;
                      onUpdateEventSchedule(
                        activePopover,
                        activePopover.date,
                        nextTime
                      );
                      setActivePopover({ ...activePopover, time: nextTime });
                    }}
                    className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {activePopover.sourceKind !== "goal" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleEvent(activePopover);
                      setActivePopover(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {activePopover.completed ? "Mark open" : "Complete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ev = activePopover;
                      setActivePopover(null);
                      onEditEvent(ev);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">
                  Goal milestone
                </span>
              )}

              {activePopover.sourceKind !== "goal" && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteEvent(activePopover);
                    setActivePopover(null);
                  }}
                  aria-label="Delete event"
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-2.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
