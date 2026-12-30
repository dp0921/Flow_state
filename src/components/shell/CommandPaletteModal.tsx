"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Droplets,
  Plus,
  Search,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { NAV_ITEMS, NavRouteId } from "@/config/app";
import { useActivePlanner } from "@/store/PlannerContext";

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: NavRouteId) => void;
  onOpenNewTask: () => void;
  onStartFocusTimer: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  onNavigate,
  onOpenNewTask,
  onStartFocusTimer,
}: CommandPaletteModalProps) {
  const planner = useActivePlanner();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const matchingSpaces = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) =>
          !q ||
          item.label.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q)
      ),
    [q]
  );

  const matchingTasks = useMemo(
    () =>
      planner.tasks
        .filter((t) => !q || t.title.toLowerCase().includes(q))
        .slice(0, 4),
    [planner.tasks, q]
  );

  const matchingHabits = useMemo(
    () =>
      planner.habits
        .filter((h) => !h.archived && (!q || h.title.toLowerCase().includes(q)))
        .slice(0, 4),
    [planner.habits, q]
  );

  const matchingBooks = useMemo(
    () =>
      planner.books
        .filter((b) => !q || b.title.toLowerCase().includes(q))
        .slice(0, 3),
    [planner.books, q]
  );

  if (!open) return null;

  const wellness = planner.wellnessDays.find(
    (w) => w.date === planner.selectedDate
  );
  const currentGlasses = wellness?.waterGlasses ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 md:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command search"
    >
      <div
        className="fixed inset-0 bg-[#081627]/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent-soft)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, habits, books, or jump to a space..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 space-y-3 overflow-y-auto p-2.5 text-xs">
          {/* Quick Actions */}
          <div>
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Actions
            </p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewTask();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--text-primary)] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                  Create a new task
                </span>
                <span className="text-[11px] text-[var(--accent-soft)]">Action</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigate("overview");
                  onStartFocusTimer();
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--text-primary)] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Timer className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                  Start 25:00 Focus Timer
                </span>
                <span className="text-[11px] text-[var(--accent-soft)]">Pomodoro</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  planner.setWaterGlasses(planner.selectedDate, currentGlasses + 1);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--text-primary)] hover:bg-white/[0.06]"
              >
                <span className="inline-flex items-center gap-2">
                  <Droplets className="h-3.5 w-3.5 text-sky-300" />
                  Log +1 glass of water
                </span>
                <span className="text-[11px] text-[var(--status-success)]">
                  Hydration
                </span>
              </button>
            </div>
          </div>

          {/* Matching Tasks */}
          {matchingTasks.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Tasks
              </p>
              <div className="space-y-0.5">
                {matchingTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      planner.toggleTask(t.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/[0.06]"
                  >
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${
                          t.completed
                            ? "text-[var(--status-success)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      />
                      <span className={t.completed ? "line-through opacity-65" : ""}>
                        {t.title}
                      </span>
                    </span>
                    <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                      {t.date}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Habits */}
          {matchingHabits.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Habits (tap to toggle today)
              </p>
              <div className="space-y-0.5">
                {matchingHabits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      planner.toggleHabitForDate(h.id, planner.selectedDate);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/[0.06]"
                  >
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                      {h.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {h.targetLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Books */}
          {matchingBooks.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Bookshelf
              </p>
              <div className="space-y-0.5">
                {matchingBooks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onNavigate("bookshelf");
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/[0.06]"
                  >
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <BookOpen className="h-3.5 w-3.5 text-amber-300" />
                      {b.title}
                    </span>
                    <span className="tabular-nums text-[11px] text-[var(--accent-soft)]">
                      {b.progressPercent}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Spaces */}
          {matchingSpaces.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Spaces
              </p>
              <div className="grid grid-cols-2 gap-1">
                {matchingSpaces.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-[var(--text-primary)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.id === "goals" ? (
                        <Target className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
                      ) : (
                        <Compass className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      )}
                      {item.label}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {item.section}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
