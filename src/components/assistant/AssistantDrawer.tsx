"use client";

import { useEffect } from "react";
import { Bot, X } from "lucide-react";
import { NavRouteId } from "@/config/app";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { FocalEntityContext } from "@/types/assistant";

interface AssistantDrawerProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  activeRoute: NavRouteId;
  focusedEntity?: FocalEntityContext;
  onNavigate: (route: NavRouteId) => void;
  onStartFocusMinutes: (minutes: number) => void;
}

export function AssistantDrawer({
  open,
  onToggle,
  onClose,
  activeRoute,
  focusedEntity,
  onNavigate,
  onStartFocusMinutes,
}: AssistantDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {/* Persistent Bottom-Right Glassmorphic Trigger (⌘J) */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label="Open Hybrid AI Assistant drawer (⌘J)"
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--accent-soft)]/45 bg-[var(--bg-card)]/90 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-transform hover:-translate-y-0.5 hover:border-[var(--accent-soft)]"
      >
        <Bot className="h-4 w-4 text-[var(--accent-soft)]" />
        <span>Assistant</span>
        <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-soft)]">
          ⌘J
        </kbd>
      </button>

      {/* Global Slide-Over Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Global AI Assistant Drawer"
        >
          <div
            className="fixed inset-0 bg-[#081627]/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Assistant drawer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
              >
                <span>ESC</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <AssistantPanel
                activeRoute={activeRoute}
                focusedEntity={focusedEntity}
                onNavigate={onNavigate}
                onStartFocusMinutes={onStartFocusMinutes}
                compact
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
