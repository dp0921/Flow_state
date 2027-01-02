"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, addMonths, format, startOfWeek } from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { PlannerCategory } from "@/config/app";
import { parseLocalDateKey, shiftDateKey, toLocalDateKey } from "@/lib/date";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import {
  CalendarEventComposerPayload,
  CalendarEventModal,
  RepeatFrequency,
} from "@/components/calendar/CalendarEventModal";
import {
  buildCalendarDisplayEvents,
  CalendarDisplayEvent,
} from "@/components/calendar/calendarEventTypes";
import { MiniCalendarSidebar } from "@/components/calendar/MiniCalendarSidebar";
import { MonthView } from "@/components/calendar/MonthView";
import { ScheduleAgendaView } from "@/components/calendar/ScheduleAgendaView";
import { TimeGridView } from "@/components/calendar/TimeGridView";

type CalendarViewMode = "day" | "week" | "month" | "schedule";

const ALL_CATEGORIES: PlannerCategory[] = [
  "work",
  "fitness",
  "self",
  "home",
  "personal",
];

function expandRepeatDates(startDate: string, repeat: RepeatFrequency): string[] {
  if (repeat === "none") return [startDate];
  if (repeat === "daily") {
    return Array.from({ length: 7 }, (_, i) => shiftDateKey(startDate, i));
  }
  if (repeat === "weekly") {
    return Array.from({ length: 4 }, (_, i) => shiftDateKey(startDate, i * 7));
  }
  // weekdays across 14 days
  const out: string[] = [];
  for (let i = 0; i < 14; i++) {
    const dk = shiftDateKey(startDate, i);
    const day = parseLocalDateKey(dk).getDay();
    if (day !== 0 && day !== 6) out.push(dk);
  }
  return out.length > 0 ? out : [startDate];
}

export function CalendarView() {
  const planner = useActivePlanner();
  const { setActiveYear } = useActiveYear();
  const {
    googleCalendarConnected,
    googleCalendarSyncing,
    googleCalendarAutoSync,
    setCalendarModalOpen,
    syncGoogleCalendarNow,
  } = useCloudSync();
  const { runWithUndo } = useUndoToast();

  useEffect(() => {
    if (googleCalendarConnected && googleCalendarAutoSync) {
      void syncGoogleCalendarNow({ silent: true });
    }
  }, [googleCalendarAutoSync, googleCalendarConnected, syncGoogleCalendarNow]);

  const [mode, setMode] = useState<CalendarViewMode>("week");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [enabledCategories, setEnabledCategories] = useState<
    Set<PlannerCategory>
  >(() => new Set(ALL_CATEGORIES));
  const [showBlocks, setShowBlocks] = useState(true);
  const [showGoals, setShowGoals] = useState(true);

  // Google Calendar Event Composer Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerDate, setComposerDate] = useState<string>(planner.selectedDate);
  const [composerStartTime, setComposerStartTime] = useState<string | undefined>(
    undefined
  );
  const [composerEndTime, setComposerEndTime] = useState<string | undefined>(
    undefined
  );
  const [editingEvent, setEditingEvent] = useState<CalendarDisplayEvent | null>(
    null
  );

  const openCreateModal = (
    date: string,
    startTime?: string,
    endTime?: string
  ) => {
    setEditingEvent(null);
    setComposerDate(date);
    setComposerStartTime(startTime);
    setComposerEndTime(endTime);
    setComposerOpen(true);
  };

  const openEditModal = (ev: CalendarDisplayEvent) => {
    setEditingEvent(ev);
    setComposerDate(ev.date);
    setComposerStartTime(ev.time);
    setComposerEndTime(undefined);
    setComposerOpen(true);
  };

  const anchor = parseLocalDateKey(planner.selectedDate);

  const headerTitle = useMemo(() => {
    if (mode === "day") {
      return format(anchor, "EEEE, d MMMM yyyy");
    }
    if (mode === "week") {
      const start = startOfWeek(anchor, { weekStartsOn: 1 });
      const end = addDays(start, 6);
      if (start.getMonth() === end.getMonth()) {
        return format(anchor, "MMMM yyyy");
      }
      return `${format(start, "MMM yyyy")} – ${format(end, "MMM yyyy")}`;
    }
    return format(anchor, "MMMM yyyy");
  }, [anchor, mode]);

  const stepPeriod = (delta: number) => {
    if (mode === "day") {
      planner.setSelectedDate(toLocalDateKey(addDays(anchor, delta)));
    } else if (mode === "week") {
      planner.setSelectedDate(toLocalDateKey(addDays(anchor, delta * 7)));
    } else {
      planner.setSelectedDate(toLocalDateKey(addMonths(anchor, delta)));
    }
  };

  const displayEvents = useMemo(
    () =>
      buildCalendarDisplayEvents({
        tasks: planner.tasks,
        scheduleBlocks: planner.scheduleBlocks ?? [],
        goals: planner.goals,
        categoryColors: planner.settings.categoryColors,
        enabledCategories,
        showBlocks,
        showGoals,
        query: searchQuery,
      }),
    [
      enabledCategories,
      planner.goals,
      planner.scheduleBlocks,
      planner.settings.categoryColors,
      planner.tasks,
      searchQuery,
      showBlocks,
      showGoals,
    ]
  );

  const handleToggleCategory = (cat: PlannerCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const handleToggleEvent = (ev: CalendarDisplayEvent) => {
    if (ev.sourceKind === "task") {
      planner.toggleTask(ev.rawId);
    } else if (ev.sourceKind === "block") {
      planner.toggleScheduleBlock(ev.rawId);
    }
  };

  const handleUpdateEventSchedule = (
    ev: CalendarDisplayEvent,
    nextDate: string,
    nextTime?: string
  ) => {
    if (ev.sourceKind === "task") {
      planner.updateTask(ev.rawId, {
        date: nextDate,
        ...(nextTime ? { time: nextTime } : {}),
      });
    } else if (ev.sourceKind === "block") {
      planner.updateScheduleBlock(ev.rawId, {
        date: nextDate,
        ...(nextTime ? { time: nextTime } : {}),
      });
    }
  };

  const handleDeleteEvent = (ev: CalendarDisplayEvent) => {
    if (ev.sourceKind === "task") {
      runWithUndo(`Deleted "${ev.title}"`, () => planner.deleteTask(ev.rawId));
    } else if (ev.sourceKind === "block") {
      runWithUndo(`Removed "${ev.title}"`, () =>
        planner.deleteScheduleBlock(ev.rawId)
      );
    }
  };

  const handleSaveComposer = (data: CalendarEventComposerPayload) => {
    if (editingEvent) {
      if (editingEvent.sourceKind === "task") {
        planner.updateTask(editingEvent.rawId, {
          title: data.title,
          date: data.date,
          time: data.allDay ? undefined : data.startTime,
          durationMinutes: data.allDay ? undefined : data.durationMinutes,
          category: data.category,
          location: data.location,
          description: data.description,
        });
      } else if (editingEvent.sourceKind === "block") {
        planner.updateScheduleBlock(editingEvent.rawId, {
          title: data.title,
          date: data.date,
          time: data.allDay ? "00:00" : data.startTime,
          durationMinutes: data.allDay ? undefined : data.durationMinutes,
          allDay: data.allDay,
          category: data.category,
          location: data.location,
          description: data.description,
        });
      }
      return;
    }

    const dates = expandRepeatDates(data.date, data.repeat);
    for (const dk of dates) {
      if (data.kind === "task") {
        planner.addTask({
          title: data.title,
          date: dk,
          time: data.allDay ? undefined : data.startTime,
          durationMinutes: data.allDay ? undefined : data.durationMinutes,
          completed: false,
          category: data.category,
          priority: 2,
          location: data.location,
          description: data.description,
        });
      } else {
        planner.addScheduleBlock({
          title: data.title,
          date: dk,
          time: data.allDay ? "00:00" : data.startTime,
          durationMinutes: data.allDay ? undefined : data.durationMinutes,
          allDay: data.allDay,
          category: data.category,
          completed: false,
          location: data.location,
          description: data.description,
        });
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-4 p-4 md:p-6">
      {/* Stitch / Google Calendar-style Top Navigation Bar */}
      <div className="obsidian-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle mini calendar sidebar"
            aria-expanded={sidebarOpen}
            className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => openCreateModal(planner.selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)] shadow-xs hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setActiveYear(now.getFullYear());
              planner.setSelectedDate(toLocalDateKey(now));
            }}
            className="rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            Today
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              aria-label="Previous period"
              className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-1.5 text-[var(--text-secondary)] hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              aria-label="Next period"
              className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-1.5 text-[var(--text-secondary)] hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="font-heading px-1 text-2xl text-[var(--text-primary)]">
            {headerTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              aria-label="Search calendar events"
              className="w-36 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-1.5 pr-2.5 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:w-44"
            />
          </div>

          <button
            type="button"
            onClick={() => setCalendarModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            <span>
              {googleCalendarSyncing
                ? "Syncing Google..."
                : googleCalendarConnected
                ? "Two-way Sync · Connected"
                : "Connect Google Calendar"}
            </span>
          </button>

          {googleCalendarConnected && (
            <button
              type="button"
              disabled={googleCalendarSyncing}
              onClick={() => void syncGoogleCalendarNow()}
              title="Run async two-way Google Calendar sync now"
              aria-label="Sync Google Calendar both ways now"
              className="rounded-xl border border-[var(--border-strong)] bg-white/5 p-1.5 text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  googleCalendarSyncing ? "animate-spin text-[var(--accent-soft)]" : ""
                }`}
              />
            </button>
          )}

          <div
            className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1"
            role="group"
            aria-label="Calendar view mode"
          >
            {(
              [
                { id: "day", label: "Day" },
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
                { id: "schedule", label: "Schedule" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                aria-pressed={mode === opt.id}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  mode === opt.id
                    ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left Mini Calendar + Filters | Right Calendar Grid */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {sidebarOpen && (
          <MiniCalendarSidebar
            selectedDate={planner.selectedDate}
            onSelectDate={planner.setSelectedDate}
            onCreateEvent={() => openCreateModal(planner.selectedDate)}
            events={displayEvents}
            categoryColors={planner.settings.categoryColors}
            enabledCategories={enabledCategories}
            onToggleCategory={handleToggleCategory}
            showBlocks={showBlocks}
            onToggleBlocks={() => setShowBlocks((b) => !b)}
            showGoals={showGoals}
            onToggleGoals={() => setShowGoals((g) => !g)}
          />
        )}

        <div className="min-w-0 flex-1">
          {mode === "day" || mode === "week" ? (
            <TimeGridView
              mode={mode}
              selectedDate={planner.selectedDate}
              events={displayEvents}
              onSelectDate={planner.setSelectedDate}
              onQuickAdd={openCreateModal}
              onEditEvent={openEditModal}
              onToggleEvent={handleToggleEvent}
              onUpdateEventSchedule={handleUpdateEventSchedule}
              onDeleteEvent={handleDeleteEvent}
            />
          ) : mode === "month" ? (
            <MonthView
              selectedDate={planner.selectedDate}
              events={displayEvents}
              onSelectDate={planner.setSelectedDate}
              onQuickAdd={(date) => openCreateModal(date)}
              onToggleEvent={openEditModal}
              onMoveEventDate={(ev, nextDate) =>
                handleUpdateEventSchedule(ev, nextDate, ev.time)
              }
            />
          ) : (
            <ScheduleAgendaView
              selectedDate={planner.selectedDate}
              events={displayEvents}
              onSelectDate={planner.setSelectedDate}
              onQuickAdd={(date) => openCreateModal(date)}
              onToggleEvent={handleToggleEvent}
            />
          )}
        </div>
      </div>

      {/* Google Calendar-style Event & Task Composer Modal */}
      <CalendarEventModal
        open={composerOpen}
        initialDate={composerDate}
        initialStartTime={composerStartTime}
        initialEndTime={composerEndTime}
        editingEvent={editingEvent}
        categoryColors={planner.settings.categoryColors}
        onClose={() => setComposerOpen(false)}
        onSave={handleSaveComposer}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
}
