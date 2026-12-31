"use client";

import { useState } from "react";
import { Check, Clock, Plus, Trash2 } from "lucide-react";
import {
  CATEGORY_LABELS,
  CategoryColorMap,
  LanguageCode,
  PlannerCategory,
} from "@/config/app";
import { guessCategory } from "@/lib/assistant";
import { getDictionary } from "@/lib/i18n";
import { useUndoToast } from "@/store/UndoToastContext";
import { Book, Goal, Project, ScheduleBlock } from "@/types/planner";
import {
  BacklogItem,
  DRAG_BACKLOG_MIME,
  MilestonesBacklogDrawer,
} from "@/components/schedule/MilestonesBacklogDrawer";

interface ScheduleBlocksCardProps {
  selectedDate: string;
  blocks: ScheduleBlock[];
  categoryColors: CategoryColorMap;
  language?: LanguageCode;
  projects?: Project[];
  goals?: Goal[];
  books?: Book[];
  onAddBlock: (input: Omit<ScheduleBlock, "id">) => void;
  onToggleBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
}

export function ScheduleBlocksCard({
  selectedDate,
  blocks,
  categoryColors,
  language = "en",
  projects = [],
  goals = [],
  books = [],
  onAddBlock,
  onToggleBlock,
  onDeleteBlock,
}: ScheduleBlocksCardProps) {
  const { runWithUndo } = useUndoToast();
  const dict = getDictionary(language);

  const [timeInput, setTimeInput] = useState("15:00");
  const [titleInput, setTitleInput] = useState("");
  const [catInput, setCatInput] = useState<PlannerCategory | "auto">("auto");

  const dayBlocks = blocks
    .filter((b) => b.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const doneCount = dayBlocks.filter((b) => b.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) return;
    const category = catInput === "auto" ? guessCategory(trimmed) : catInput;
    onAddBlock({
      date: selectedDate,
      time: timeInput || "09:00",
      title: trimmed,
      category,
      completed: false,
    });
    setTitleInput("");
  };

  const handlePlaceBacklog = (item: BacklogItem) => {
    onAddBlock({
      date: selectedDate,
      time: timeInput || "15:00",
      title: item.title,
      category: item.category,
      completed: false,
    });
  };

  return (
    <section
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        const raw = e.dataTransfer.getData(DRAG_BACKLOG_MIME);
        if (!raw) return;
        try {
          const item = JSON.parse(raw) as BacklogItem;
          handlePlaceBacklog(item);
        } catch {
          // Ignore malformed drop payload
        }
      }}
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--accent-soft)]" />
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            {dict.timeBlocking}
          </h3>
        </div>
        <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
          {doneCount} / {dayBlocks.length} blocks
        </span>
      </div>

      {dayBlocks.length === 0 ? (
        <p className="py-5 text-center text-xs text-[var(--text-muted)]">
          No time blocks scheduled for today. Add a block below.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {dayBlocks.map((block) => {
            const catColor = categoryColors[block.category] ?? "#D98E4A";
            return (
              <li
                key={block.id}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleBlock(block.id)}
                    aria-label={
                      block.completed
                        ? `Mark ${block.title} incomplete`
                        : `Complete ${block.title}`
                    }
                    aria-pressed={block.completed}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      block.completed
                        ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                        : "border-[var(--border-strong)] hover:border-[var(--accent-soft)]"
                    }`}
                  >
                    {block.completed && <Check className="h-2.5 w-2.5" />}
                  </button>

                  <span className="tabular-nums shrink-0 font-semibold text-[var(--text-muted)]">
                    {block.time}
                  </span>

                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: catColor }}
                    title={CATEGORY_LABELS[block.category]}
                  />

                  <span
                    className={`truncate ${
                      block.completed
                        ? "text-[var(--text-muted)] line-through"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {block.title}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className="hidden rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-block"
                    style={{
                      backgroundColor: `${catColor}22`,
                      color: catColor,
                    }}
                  >
                    {CATEGORY_LABELS[block.category]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runWithUndo(`Removed "${block.title}"`, () =>
                        onDeleteBlock(block.id)
                      )
                    }
                    aria-label={`Delete time block ${block.title}`}
                    className="rounded-lg p-1 text-[var(--text-muted)] opacity-60 transition-opacity hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3"
      >
        <div className="flex min-w-0 items-center gap-2">
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="+ Block time (e.g., Deep work 4pm)"
            aria-label="Add time block"
            className="min-w-0 flex-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-[clamp(0.75rem,0.82vw,0.875rem)] text-[var(--text-primary)] placeholder:truncate placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add block
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="time"
            value={timeInput}
            onChange={(e) => setTimeInput(e.target.value)}
            aria-label="Time block start time"
            className="tabular-nums rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          />
          <select
            value={catInput}
            onChange={(e) =>
              setCatInput(e.target.value as PlannerCategory | "auto")
            }
            aria-label="Time block category"
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
          >
            <option value="auto">Auto category</option>
            <option value="work">Work</option>
            <option value="fitness">Fitness</option>
            <option value="self">Self-care</option>
            <option value="home">Home</option>
            <option value="personal">Personal</option>
          </select>
        </div>
      </form>

      <MilestonesBacklogDrawer
        projects={projects}
        goals={goals}
        books={books}
        actionLabel="Schedule"
        onPlaceItem={handlePlaceBacklog}
      />
    </section>
  );
}
