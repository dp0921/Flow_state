"use client";

import { useEffect, useState } from "react";
import { Archive, RotateCcw, X } from "lucide-react";
import { Habit } from "@/types/planner";

const COLOR_OPTIONS = [
  { token: "--habit-tile-1", label: "Forest" },
  { token: "--habit-tile-2", label: "Amber" },
  { token: "--habit-tile-3", label: "Violet" },
  { token: "--habit-tile-4", label: "Slate" },
  { token: "--habit-tile-5", label: "Plum" },
  { token: "--habit-tile-6", label: "Indigo" },
];

interface HabitModalProps {
  open: boolean;
  habit: Habit | null; // null = create mode
  onClose: () => void;
  onSave: (data: { title: string; targetLabel: string; colorToken: string }) => void;
  onToggleArchive?: (habit: Habit) => void;
}

export function HabitModal({
  open,
  habit,
  onClose,
  onSave,
  onToggleArchive,
}: HabitModalProps) {
  const [title, setTitle] = useState("");
  const [targetLabel, setTargetLabel] = useState("");
  const [colorToken, setColorToken] = useState("--habit-tile-1");

  useEffect(() => {
    if (habit) {
      setTitle(habit.title);
      setTargetLabel(habit.targetLabel);
      setColorToken(habit.colorToken);
    } else {
      setTitle("");
      setTargetLabel("");
      setColorToken("--habit-tile-1");
    }
  }, [habit, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      targetLabel: targetLabel.trim() || "Daily",
      colorToken,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="habit-modal-title"
            className="font-heading text-2xl text-[var(--text-primary)]"
          >
            {habit ? "Edit habit" : "Add habit"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="habit-title-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Title
            </label>
            <input
              id="habit-title-input"
              type="text"
              autoFocus
              required
              placeholder="e.g. Read"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="habit-target-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Daily target
            </label>
            <input
              id="habit-target-input"
              type="text"
              placeholder="e.g. 10 pages"
              value={targetLabel}
              onChange={(e) => setTargetLabel(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
              Tile colour
            </span>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((opt) => {
                const selected = colorToken === opt.token;
                return (
                  <button
                    key={opt.token}
                    type="button"
                    onClick={() => setColorToken(opt.token)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs ${
                      selected
                        ? "border-white text-white"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                    style={{ backgroundColor: `var(${opt.token})` }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {habit && onToggleArchive ? (
              <button
                type="button"
                onClick={() => {
                  onToggleArchive(habit);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
              >
                {habit.archived ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </>
                ) : (
                  <>
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </>
                )}
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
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
