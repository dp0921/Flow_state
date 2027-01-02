"use client";

import { useEffect, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  CATEGORY_LABELS,
  CategoryColorMap,
  DEFAULT_CATEGORY_COLORS,
  PlannerCategory,
} from "@/config/app";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/date";
import { CalendarDisplayEvent } from "@/components/calendar/calendarEventTypes";

const MINI_WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const CATEGORIES: PlannerCategory[] = [
  "work",
  "fitness",
  "self",
  "home",
  "personal",
];

interface MiniCalendarSidebarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onCreateEvent: () => void;
  events: CalendarDisplayEvent[];
  categoryColors?: CategoryColorMap;
  enabledCategories: Set<PlannerCategory>;
  onToggleCategory: (cat: PlannerCategory) => void;
  showBlocks: boolean;
  onToggleBlocks: () => void;
  showGoals: boolean;
  onToggleGoals: () => void;
}

/**
 * Google Calendar-style left rail with "+ Create" pill, interactive mini
 * month navigator, and "My calendars" color filter checkboxes.
 */
export function MiniCalendarSidebar({
  selectedDate,
  onSelectDate,
  onCreateEvent,
  events,
  categoryColors = DEFAULT_CATEGORY_COLORS,
  enabledCategories,
  onToggleCategory,
  showBlocks,
  onToggleBlocks,
  showGoals,
  onToggleGoals,
}: MiniCalendarSidebarProps) {
  const [miniAnchor, setMiniAnchor] = useState<string>(selectedDate);
  const [todayKey, setTodayKey] = useState<string | null>(null);

  useEffect(() => {
    setTodayKey(toLocalDateKey(new Date()));
  }, []);

  useEffect(() => {
    setMiniAnchor(selectedDate);
  }, [selectedDate]);

  const anchorDate = parseLocalDateKey(miniAnchor);
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let cur = gridStart;
  while (cur <= gridEnd) {
    days.push(cur);
    cur = addDays(cur, 1);
  }

  const eventDateSet = new Set(events.map((e) => e.date));

  return (
    <aside
      aria-label="Calendar mini navigator and filters"
      className="obsidian-glass flex w-full shrink-0 flex-col gap-5 rounded-2xl p-4 lg:w-[232px]"
    >
      {/* Google Calendar-style "+ Create" button */}
      <button
        type="button"
        onClick={onCreateEvent}
        className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/18 bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-primary-hover)] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(67,98,195,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110"
      >
        <Plus className="h-4 w-4" />
        <span>Create</span>
      </button>

      {/* Mini Month Grid */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {format(monthStart, "MMMM yyyy")}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                setMiniAnchor(toLocalDateKey(addMonths(anchorDate, -1)))
              }
              aria-label="Mini calendar previous month"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setMiniAnchor(toLocalDateKey(addMonths(anchorDate, 1)))
              }
              aria-label="Mini calendar next month"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[var(--text-muted)]">
          {MINI_WEEKDAYS.map((d, i) => (
            <div key={i} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {days.map((d) => {
            const key = toLocalDateKey(d);
            const inMonth = isSameMonth(d, monthStart);
            const isSelected = key === selectedDate;
            const isToday = todayKey !== null && key === todayKey;
            const hasEvent = eventDateSet.has(key);

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDate(key)}
                className={`relative flex h-7 w-7 mx-auto flex-col items-center justify-center rounded-full text-[11px] tabular-nums transition-colors ${
                  isSelected
                    ? "bg-[var(--accent-primary)] font-semibold text-white shadow-[0_0_12px_rgba(67,98,195,0.5)]"
                    : isToday
                    ? "border border-[var(--accent-soft)]/70 font-semibold text-[var(--accent-soft)]"
                    : inMonth
                    ? "text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                    : "text-[var(--text-muted)]/40 hover:bg-white/5"
                }`}
              >
                <span>{format(d, "d")}</span>
                {hasEvent && !isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent-soft)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* My Calendars (Category Checkboxes like Google Calendar) */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        <p className="mb-2 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          My calendars
        </p>
        <div className="space-y-1.5">
          {CATEGORIES.map((cat) => {
            const checked = enabledCategories.has(cat);
            const hex = categoryColors[cat] ?? DEFAULT_CATEGORY_COLORS[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                aria-pressed={checked}
                className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-xs text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors"
                  style={{
                    borderColor: hex,
                    backgroundColor: checked ? hex : "transparent",
                  }}
                >
                  {checked && <Check className="h-2.5 w-2.5 text-white" />}
                </span>
                <span className="truncate">{CATEGORY_LABELS[cat]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Layers (Time blocks & Goals) */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        <p className="mb-2 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Other layers
        </p>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onToggleBlocks}
            aria-pressed={showBlocks}
            className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-xs text-[var(--text-secondary)] hover:bg-white/5"
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                showBlocks
                  ? "border-sky-400 bg-sky-500 text-white"
                  : "border-[var(--border-strong)]"
              }`}
            >
              {showBlocks && <Check className="h-2.5 w-2.5" />}
            </span>
            <span>Time blocks</span>
          </button>
          <button
            type="button"
            onClick={onToggleGoals}
            aria-pressed={showGoals}
            className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-xs text-[var(--text-secondary)] hover:bg-white/5"
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                showGoals
                  ? "border-emerald-400 bg-emerald-500 text-white"
                  : "border-[var(--border-strong)]"
              }`}
            >
              {showGoals && <Check className="h-2.5 w-2.5" />}
            </span>
            <span>Goal milestones</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
