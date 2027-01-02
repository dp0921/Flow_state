"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { formatToolbarDate } from "@/lib/date";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { VirtualizedList } from "@/components/ui/VirtualizedList";

export function JournalView() {
  const planner = useActivePlanner();
  const { runWithUndo } = useUndoToast();
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<"journal" | "notebook">("journal");
  const [focusTyping, setFocusTyping] = useState(false);

  // Daily journal state
  const currentEntry = planner.journalEntries.find(
    (e) => e.date === planner.selectedDate
  );
  const [mindText, setMindText] = useState(currentEntry?.mindText ?? "");
  const [gratitudeItems, setGratitudeItems] = useState(
    currentEntry?.gratitudeItems ?? ""
  );
  const [savedToast, setSavedToast] = useState(false);

  // Split-pane Notebook state
  const notes = planner.notes ?? [];
  const [noteQuery, setNoteQuery] = useState("");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    notes[0]?.id ?? null
  );

  useEffect(() => {
    setMindText(currentEntry?.mindText ?? "");
    setGratitudeItems(currentEntry?.gratitudeItems ?? "");
  }, [
    planner.selectedDate,
    currentEntry?.mindText,
    currentEntry?.gratitudeItems,
  ]);

  const sortedEntries = [...planner.journalEntries].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const filteredNotes = notes.filter((n) => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
    );
  });

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    planner.saveJournalEntry(planner.selectedDate, mindText, gratitudeItems);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      {/* Mode Switcher: Daily Journal | Split-Pane Notebook */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs"
          role="tablist"
          aria-label="Journal and notes workspace mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "journal"}
            onClick={() => setMode("journal")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
              mode === "journal"
                ? "bg-[var(--accent-primary)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Daily journal
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "notebook"}
            onClick={() => setMode("notebook")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
              mode === "notebook"
                ? "bg-[var(--accent-primary)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Notebook ({notes.length})
          </button>
        </div>

        {mode === "notebook" && (
          <button
            type="button"
            onClick={() => {
              const id = planner.addNote("New note", "");
              setSelectedNoteId(id);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New note
          </button>
        )}
      </div>

      {mode === "journal" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="obsidian-glass stationery-surface rounded-2xl p-4 transition-shadow duration-500 md:p-5 lg:col-span-7">
            <h2 className="font-heading mb-4 text-2xl text-[var(--text-primary)]">
              Daily journal
            </h2>

            <form onSubmit={handleSaveJournal} className="space-y-4">
              <div>
                <label
                  htmlFor="journal-mind"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  What&apos;s on your mind?
                </label>
                <textarea
                  id="journal-mind"
                  rows={4}
                  placeholder="Write freely about your day..."
                  value={mindText}
                  onFocus={() => setFocusTyping(true)}
                  onBlur={() => setFocusTyping(false)}
                  onChange={(e) => setMindText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)]/85 p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="journal-gratitude"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Three things I&apos;m grateful for
                </label>
                <textarea
                  id="journal-gratitude"
                  rows={4}
                  placeholder="1. A quiet morning..."
                  value={gratitudeItems}
                  onFocus={() => setFocusTyping(true)}
                  onBlur={() => setFocusTyping(false)}
                  onChange={(e) => setGratitudeItems(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)]/85 p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  Save entry
                </button>

                {savedToast && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-1.5 text-xs font-medium text-[var(--status-success)]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Journal saved
                  </span>
                )}
              </div>
            </form>
          </section>

          <section
            className={`obsidian-glass rounded-2xl p-4 transition-opacity duration-500 md:p-5 lg:col-span-5 ${
              focusTyping ? "opacity-50" : "opacity-100"
            }`}
          >
            <h2 className="font-heading mb-4 text-2xl text-[var(--text-primary)]">
              Past entries
            </h2>

            {sortedEntries.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No saved entries yet.
              </p>
            ) : (
              <VirtualizedList
                items={sortedEntries}
                itemHeight={76}
                maxHeight={420}
                threshold={100}
                className="space-y-2.5"
                getKey={(entry) => entry.date}
                renderItem={(entry, idx) => {
                  const isSelected = entry.date === planner.selectedDate;
                  const fanDeg =
                    !prefersReduced && sortedEntries.length <= 100
                      ? (idx % 3 - 1) * 1.1
                      : 0;
                  return (
                    <motion.button
                      type="button"
                      whileHover={
                        prefersReduced ? undefined : { y: -3, rotate: 0, scale: 1.015 }
                      }
                      transition={SPATIAL_SPRING}
                      style={{ rotate: isSelected ? 0 : fanDeg }}
                      onClick={() => planner.setSelectedDate(entry.date)}
                      className={`w-full rounded-xl border p-3.5 text-left shadow-[0_8px_20px_-10px_rgba(0,0,0,0.45)] transition-colors ${
                        isSelected
                          ? "border-[var(--accent-soft)]/55 bg-[var(--accent-primary)]/18"
                          : "border-[var(--border-subtle)] border-t-white/15 bg-white/[0.04] hover:bg-white/8"
                      }`}
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {formatToolbarDate(entry.date)}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                        {entry.mindText || entry.gratitudeItems || "Empty entry"}
                      </p>
                    </motion.button>
                  );
                }}
              />
            )}
          </section>
        </div>
      ) : (
        /* Split-Pane Searchable Notebook (PDF Process 8) */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <aside className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 lg:col-span-4">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder="Search notes..."
                aria-label="Search notes"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No matching notes found.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {filteredNotes.map((note) => {
                  const selected = activeNote?.id === note.id;
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedNoteId(note.id)}
                        className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? "border-[var(--accent-soft)]/50 bg-[var(--accent-primary)]/15"
                            : "border-transparent bg-[var(--bg-input)] hover:border-[var(--border-subtle)]"
                        }`}
                      >
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {note.title || "Untitled note"}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                          {note.body || "Empty note"}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-6 lg:col-span-8">
            {!activeNote ? (
              <div className="flex h-64 flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
                <NotebookPen className="mb-2 h-6 w-6 opacity-50" />
                <p>Select a note or click &quot;New note&quot; to start writing.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) =>
                      planner.updateNote(activeNote.id, { title: e.target.value })
                    }
                    placeholder="Note title..."
                    aria-label="Note title"
                    className="font-heading min-w-0 flex-1 bg-transparent text-2xl text-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeNote;
                      runWithUndo(`Deleted note "${target.title}"`, () =>
                        planner.deleteNote(target.id)
                      );
                      setSelectedNoteId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>

                <textarea
                  rows={12}
                  value={activeNote.body}
                  onChange={(e) =>
                    planner.updateNote(activeNote.id, { body: e.target.value })
                  }
                  placeholder="Write anything — auto-saves as you type..."
                  aria-label="Note content"
                  className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
                />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
