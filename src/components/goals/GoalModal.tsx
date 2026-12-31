"use client";

import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import { useActiveYear } from "@/store/ActiveYearContext";
import { Goal } from "@/types/planner";

interface GoalModalProps {
  open: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSave: (data: Omit<Goal, "id">) => void;
  onDelete?: (id: string) => void;
}

export function GoalModal({
  open,
  goal,
  onClose,
  onSave,
  onDelete,
}: GoalModalProps) {
  const { activeYear } = useActiveYear();
  const defaultTarget = `31 Dec ${activeYear}`;
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState(defaultTarget);
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (goal) {
      setTitle(goal.title);
      setTargetDate(goal.targetDate);
      setProgress(goal.progress);
      setNotes(goal.notes);
    } else {
      setTitle("");
      setTargetDate(`31 Dec ${activeYear}`);
      setProgress(0);
      setNotes("");
    }
  }, [goal, open, activeYear]);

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
      targetDate: targetDate.trim() || `31 Dec ${activeYear}`,
      progress: Math.max(0, Math.min(100, Number(progress) || 0)),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="goal-modal-title"
            className="font-heading text-2xl text-[var(--text-primary)]"
          >
            {goal ? "Edit goal" : "Add goal"}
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
              htmlFor="goal-title-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Title
            </label>
            <input
              id="goal-title-input"
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="goal-date-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Target date
            </label>
            <input
              id="goal-date-input"
              type="text"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="goal-progress-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Progress (%)
            </label>
            <input
              id="goal-progress-input"
              type="number"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="goal-notes-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Notes
            </label>
            <input
              id="goal-notes-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {goal && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(goal.id);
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
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
