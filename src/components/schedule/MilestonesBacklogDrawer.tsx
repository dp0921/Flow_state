"use client";

import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  GripVertical,
  Plus,
  Target,
} from "lucide-react";
import { PlannerCategory } from "@/config/app";
import { Book, Goal, Project } from "@/types/planner";

export interface BacklogItem {
  id: string;
  title: string;
  subtitle: string;
  kind: "project" | "goal" | "book";
  category: PlannerCategory;
}

interface MilestonesBacklogDrawerProps {
  projects?: Project[];
  goals?: Goal[];
  books?: Book[];
  actionLabel?: string;
  onPlaceItem: (item: BacklogItem) => void;
}

export const DRAG_BACKLOG_MIME = "application/x-flow-state-backlog";

export function MilestonesBacklogDrawer({
  projects = [],
  goals = [],
  books = [],
  actionLabel = "Add",
  onPlaceItem,
}: MilestonesBacklogDrawerProps) {
  const [open, setOpen] = useState(false);

  const items: BacklogItem[] = [];

  for (const proj of projects) {
    if (proj.archived) continue;
    for (const ms of proj.milestones) {
      if (ms.completed) continue;
      items.push({
        id: `proj-ms-${ms.id}`,
        title: ms.title,
        subtitle: `Project: ${proj.title}`,
        kind: "project",
        category: "work",
      });
    }
  }

  for (const goal of goals) {
    for (const ms of goal.milestones ?? []) {
      if (ms.completed) continue;
      items.push({
        id: `goal-ms-${ms.id}`,
        title: ms.title,
        subtitle: `Goal: ${goal.title}`,
        kind: "goal",
        category: goal.category ?? "personal",
      });
    }
  }

  for (const book of books) {
    if (book.progressPercent >= 100) continue;
    items.push({
      id: `book-${book.id}`,
      title: `Read ${book.title}`,
      subtitle: `Bookshelf · ${book.progressPercent}% read`,
      kind: "book",
      category: "self",
    });
  }

  if (items.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)]/70">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <span className="inline-flex items-center gap-1.5">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
          )}
          <span>Milestones &amp; reading sessions backlog</span>
        </span>
        <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[10.5px] text-[var(--text-muted)]">
          {items.length} ready
        </span>
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] p-2.5">
          <p className="mb-2 text-[10.5px] text-[var(--text-muted)]">
            Drag any item into a time slot or click {actionLabel} to schedule it.
          </p>
          <ul className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {items.slice(0, 12).map((item) => (
              <li
                key={item.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_BACKLOG_MIME, JSON.stringify(item));
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <GripVertical
                    className="h-3 w-3 shrink-0 cursor-grab text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  {item.kind === "project" ? (
                    <FolderKanban className="h-3 w-3 shrink-0 text-[var(--accent-soft)]" />
                  ) : item.kind === "goal" ? (
                    <Target className="h-3 w-3 shrink-0 text-amber-300" />
                  ) : (
                    <BookOpen className="h-3 w-3 shrink-0 text-emerald-300" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">
                      {item.subtitle}
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onPlaceItem(item)}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-white/5 px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent-soft)] hover:bg-white/10"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {actionLabel}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
