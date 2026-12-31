"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import {
  applyOverviewPreset,
  LayoutPreset,
  OVERVIEW_WIDGET_LABELS,
  OverviewLayoutConfig,
  OverviewWidgetId,
} from "@/types/layout";

interface OverviewCustomizerPanelProps {
  layout: OverviewLayoutConfig;
  onChange: (next: OverviewLayoutConfig) => void;
  onClose: () => void;
}

export function OverviewCustomizerPanel({
  layout,
  onChange,
  onClose,
}: OverviewCustomizerPanelProps) {
  const [draggedId, setDraggedId] = useState<OverviewWidgetId | null>(null);

  const moveWidget = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= layout.order.length) return;
    const nextOrder = [...layout.order];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    onChange({
      ...layout,
      preset: "custom",
      order: nextOrder,
    });
  };

  const reorderByDrop = (targetId: OverviewWidgetId) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = layout.order.indexOf(draggedId);
    const toIdx = layout.order.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const nextOrder = [...layout.order];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    setDraggedId(null);
    onChange({
      ...layout,
      preset: "custom",
      order: nextOrder,
    });
  };

  const toggleVisibility = (id: OverviewWidgetId) => {
    const isHidden = layout.hidden.includes(id);
    const nextHidden = isHidden
      ? layout.hidden.filter((h) => h !== id)
      : [...layout.hidden, id];
    onChange({
      ...layout,
      preset: "custom",
      hidden: nextHidden,
    });
  };

  const selectPreset = (preset: Exclude<LayoutPreset, "custom">) => {
    onChange(applyOverviewPreset(preset));
  };

  return (
    <section
      aria-label="Customize Overview layout"
      className="rounded-2xl border border-[var(--accent-soft)]/35 bg-[var(--bg-card)] p-4 shadow-lg md:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            Customize Overview Layout
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Drag to reorder widgets, toggle visibility, or switch between presets. Saved automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectPreset("minimal_focus")}
            aria-pressed={layout.preset === "minimal_focus"}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              layout.preset === "minimal_focus"
                ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-white/5"
            }`}
          >
            <Target className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            Minimal Focus
          </button>

          <button
            type="button"
            onClick={() => selectPreset("holistic")}
            aria-pressed={layout.preset === "holistic"}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              layout.preset === "holistic"
                ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-white/5"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[var(--status-success)]" />
            Holistic Dashboard
          </button>

          <button
            type="button"
            onClick={() => selectPreset("holistic")}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-primary)]"
            title="Reset to default layout"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Sparkles className="h-3 w-3" />
            Done
          </button>
        </div>
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {layout.order.map((id, idx) => {
          const isHidden = layout.hidden.includes(id);
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDraggedId(id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => reorderByDrop(id)}
              onDragEnd={() => setDraggedId(null)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                draggedId === id
                  ? "border-[var(--accent-soft)] bg-[var(--accent-primary)]/15 opacity-70"
                  : isHidden
                  ? "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-muted)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <GripVertical
                  className="h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <span className="truncate font-medium">
                  {OVERVIEW_WIDGET_LABELS[id]}
                </span>
              </span>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => moveWidget(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${OVERVIEW_WIDGET_LABELS[id]} up`}
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveWidget(idx, 1)}
                  disabled={idx === layout.order.length - 1}
                  aria-label={`Move ${OVERVIEW_WIDGET_LABELS[id]} down`}
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisibility(id)}
                  aria-label={
                    isHidden
                      ? `Show ${OVERVIEW_WIDGET_LABELS[id]}`
                      : `Hide ${OVERVIEW_WIDGET_LABELS[id]}`
                  }
                  aria-pressed={!isHidden}
                  className={`rounded p-1 transition-colors ${
                    isHidden
                      ? "text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                      : "text-[var(--status-success)] hover:bg-white/10"
                  }`}
                >
                  {isHidden ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
