"use client";

import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import { Book } from "@/types/planner";

const SPINE_COLORS = [
  { hex: "#285943", label: "Forest" },
  { hex: "#8f4a56", label: "Terracotta" },
  { hex: "#32589e", label: "Cobalt" },
  { hex: "#634c8c", label: "Violet" },
  { hex: "#5a4a35", label: "Bronze" },
];

interface BookModalProps {
  open: boolean;
  book: Book | null;
  onClose: () => void;
  onSave: (data: { title: string; progressPercent: number; spineColor: string }) => void;
  onDelete?: (id: string) => void;
}

export function BookModal({
  open,
  book,
  onClose,
  onSave,
  onDelete,
}: BookModalProps) {
  const [title, setTitle] = useState("");
  const [progress, setProgress] = useState(0);
  const [spineColor, setSpineColor] = useState("#285943");

  useEffect(() => {
    if (book) {
      setTitle(book.title);
      setProgress(book.progressPercent);
      setSpineColor(book.spineColor);
    } else {
      setTitle("");
      setProgress(0);
      setSpineColor("#285943");
    }
  }, [book, open]);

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
      progressPercent: Math.max(0, Math.min(100, Number(progress) || 0)),
      spineColor,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="book-modal-title"
            className="font-heading text-2xl text-[var(--text-primary)]"
          >
            {book ? "Edit book progress" : "Add book"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="book-title-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Book title
            </label>
            <input
              id="book-title-input"
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="book-progress-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Ribbon Bookmark Progress
              </label>
              <span className="tabular-nums text-xs font-semibold text-amber-200">
                {progress}%
              </span>
            </div>
            {/* 3D Ribbon Bookmark Scrubber */}
            <div className="relative h-6 rounded-xl border border-white/12 bg-[var(--bg-input)] px-1 flex items-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
              <div
                className="h-2.5 rounded-full transition-all"
                style={{
                  width: `${progress}%`,
                  background: `linear-gradient(90deg, ${spineColor} 0%, #fbbf24 100%)`,
                  boxShadow: "0 0 12px rgba(251,191,36,0.35)",
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-3 -translate-x-1/2 rounded-b-sm bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 shadow-[0_4px_10px_rgba(251,191,36,0.55)] transition-all"
                style={{ left: `${Math.max(4, Math.min(96, progress))}%` }}
              />
              <input
                id="book-progress-input"
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
          </div>

          {!book && (
            <div>
              <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                Spine colour
              </span>
              <div className="flex flex-wrap gap-2">
                {SPINE_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSpineColor(c.hex)}
                    aria-pressed={spineColor === c.hex}
                    className={`rounded-xl border px-3 py-1.5 text-xs text-white ${
                      spineColor === c.hex ? "border-white" : "border-white/20"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {book && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(book.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200"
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
