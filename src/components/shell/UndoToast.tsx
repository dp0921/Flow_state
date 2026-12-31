"use client";

import { RotateCcw, X } from "lucide-react";
import { useUndoToast } from "@/store/UndoToastContext";

export function UndoToast() {
  const { activeUndo, triggerUndo, dismissUndo } = useUndoToast();
  if (!activeUndo) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2.5 text-xs text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
    >
      <span>{activeUndo.message}</span>
      <button
        type="button"
        onClick={triggerUndo}
        className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-2.5 py-1 font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
      >
        <RotateCcw className="h-3 w-3" />
        Undo
      </button>
      <button
        type="button"
        onClick={dismissUndo}
        aria-label="Dismiss undo notice"
        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
