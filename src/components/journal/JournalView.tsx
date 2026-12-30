"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { formatToolbarDate } from "@/lib/date";
import { useActivePlanner } from "@/store/PlannerContext";

export function JournalView() {
  const planner = useActivePlanner();
  const currentEntry = planner.journalEntries.find(
    (e) => e.date === planner.selectedDate
  );

  const [mindText, setMindText] = useState(currentEntry?.mindText ?? "");
  const [gratitudeItems, setGratitudeItems] = useState(
    currentEntry?.gratitudeItems ?? ""
  );
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setMindText(currentEntry?.mindText ?? "");
    setGratitudeItems(currentEntry?.gratitudeItems ?? "");
  }, [planner.selectedDate, currentEntry?.mindText, currentEntry?.gratitudeItems]);

  const sortedEntries = [...planner.journalEntries].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    planner.saveJournalEntry(planner.selectedDate, mindText, gratitudeItems);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <h2 className="font-heading mb-4 text-2xl text-[var(--text-primary)]">
            Daily journal
          </h2>

          <form onSubmit={handleSave} className="space-y-4">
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
                onChange={(e) => setMindText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
                onChange={(e) => setGratitudeItems(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <h2 className="font-heading mb-4 text-2xl text-[var(--text-primary)]">
            Past entries
          </h2>

          {sortedEntries.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No saved entries yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {sortedEntries.map((entry) => {
                const isSelected = entry.date === planner.selectedDate;
                return (
                  <li key={entry.date}>
                    <button
                      type="button"
                      onClick={() => planner.setSelectedDate(entry.date)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? "border-[var(--accent-soft)]/50 bg-[var(--accent-primary)]/15"
                          : "border-[var(--border-subtle)] bg-white/[0.03] hover:bg-white/5"
                      }`}
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {formatToolbarDate(entry.date)}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                        {entry.mindText || entry.gratitudeItems || "Empty entry"}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
