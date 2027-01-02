"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CategoryColorMap,
  DEFAULT_CATEGORY_COLORS,
  PlannerCategory,
} from "@/config/app";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { CalendarDisplayEvent } from "@/components/calendar/calendarEventTypes";

export type RepeatFrequency = "none" | "daily" | "weekdays" | "weekly";

export interface CalendarEventComposerPayload {
  kind: "block" | "task";
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  allDay: boolean;
  category: PlannerCategory;
  location?: string;
  description?: string;
  repeat: RepeatFrequency;
}

interface CalendarEventModalProps {
  open: boolean;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  editingEvent?: CalendarDisplayEvent | null;
  categoryColors?: CategoryColorMap;
  onClose: () => void;
  onSave: (payload: CalendarEventComposerPayload) => void;
  onDelete?: (ev: CalendarDisplayEvent) => void;
}

const CATEGORIES: PlannerCategory[] = [
  "work",
  "fitness",
  "self",
  "home",
  "personal",
];

function toMins(t: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return 9 * 60;
  return Number(m[1]) * 60 + Number(m[2]);
}

function fromMins(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(
    clamped % 60
  ).padStart(2, "0")}`;
}

/**
 * Full Google Calendar-style Event & Task Composer modal:
 * title, Event/Task tabs, All-day toggle, Start/End time, Repeat rules,
 * category color picker, location, and description.
 */
export function CalendarEventModal({
  open,
  initialDate,
  initialStartTime,
  initialEndTime,
  editingEvent = null,
  categoryColors = DEFAULT_CATEGORY_COLORS,
  onClose,
  onSave,
  onDelete,
}: CalendarEventModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  useFocusTrap(containerRef, open, onClose);

  const [kind, setKind] = useState<"block" | "task">("block");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime ?? "09:00");
  const [endTime, setEndTime] = useState(initialEndTime ?? "10:00");
  const [allDay, setAllDay] = useState(false);
  const [category, setCategory] = useState<PlannerCategory>("work");
  const [repeat, setRepeat] = useState<RepeatFrequency>("none");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      setKind(editingEvent.sourceKind === "task" ? "task" : "block");
      setTitle(editingEvent.title);
      setDate(editingEvent.date);
      const st = editingEvent.time ?? "09:00";
      setStartTime(st);
      setEndTime(fromMins(toMins(st) + (editingEvent.durationMinutes || 60)));
      setAllDay(editingEvent.isAllDay);
      setCategory(editingEvent.category);
      setRepeat("none");
      setLocation(editingEvent.location ?? "");
      setDescription(editingEvent.description ?? "");
    } else {
      setKind("block");
      setTitle("");
      setDate(initialDate);
      const st = initialStartTime ?? "09:00";
      const et = initialEndTime ?? fromMins(toMins(st) + 60);
      setStartTime(st);
      setEndTime(et);
      setAllDay(false);
      setCategory("work");
      setRepeat("none");
      setLocation("");
      setDescription("");
    }
  }, [editingEvent, initialDate, initialEndTime, initialStartTime, open]);

  if (!open) return null;

  const computedDuration = Math.max(15, toMins(endTime) - toMins(startTime));

  const handleStartTimeChange = (nextStart: string) => {
    const prevDur = Math.max(15, toMins(endTime) - toMins(startTime));
    setStartTime(nextStart);
    setEndTime(fromMins(toMins(nextStart) + prevDur));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      kind,
      title: title.trim(),
      date,
      startTime,
      endTime,
      durationMinutes: allDay ? 0 : computedDuration,
      allDay,
      category,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      repeat,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gcal-composer-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        ref={containerRef}
        className="obsidian-glass relative z-10 w-full max-w-lg rounded-2xl p-5 shadow-2xl md:p-6"
      >
        <div className="mb-3 flex items-center justify-between">
          <span
            id="gcal-composer-title"
            className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase"
          >
            {editingEvent ? "Edit calendar entry" : "Create calendar entry"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event composer"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Google Calendar-style prominent title input */}
          <input
            type="text"
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add title"
            aria-label="Event title"
            className="w-full border-b-2 border-[var(--border-strong)] bg-transparent pb-2 font-heading text-2xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />

          {/* Event vs Task type tabs */}
          {!editingEvent && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Entry type"
                className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1 text-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={kind === "block"}
                  onClick={() => setKind("block")}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    kind === "block"
                      ? "bg-[#1a73e8] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Event
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={kind === "task"}
                  onClick={() => setKind("task")}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    kind === "task"
                      ? "bg-[#1a73e8] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Task
                </button>
              </div>

              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#1a73e8]"
                />
                All day
              </label>
            </div>
          )}

          {/* Date & Time Row */}
          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="h-3 w-3" />
                Date
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>

            {!allDay && (
              <>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Start time
                  </span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    className="tabular-nums rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                  <span>End time ({computedDuration}m)</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="tabular-nums rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                </label>
              </>
            )}
          </div>

          {/* Repeat & Category Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!editingEvent && (
              <label className="flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Repeat className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  Repeat
                </span>
                <select
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value as RepeatFrequency)}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="none">Does not repeat</option>
                  <option value="daily">Daily (7 days)</option>
                  <option value="weekdays">Every weekday (Mon–Fri, 2 wks)</option>
                  <option value="weekly">Weekly (4 weeks)</option>
                </select>
              </label>
            )}

            <div className={!editingEvent ? "" : "sm:col-span-2"}>
              <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Calendar color
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const hex = categoryColors[cat] ?? DEFAULT_CATEGORY_COLORS[cat];
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? "border-white/50 bg-white/15 text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/10"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{CATEGORY_LABELS[cat]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Location & Description */}
          <div className="space-y-2.5">
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location or meeting link"
                aria-label="Event location"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="relative">
              <AlignLeft className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add description"
                aria-label="Event description"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2">
            {editingEvent && editingEvent.sourceKind !== "goal" && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingEvent);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1a73e8] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1557b0]"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
