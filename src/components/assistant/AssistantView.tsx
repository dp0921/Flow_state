"use client";

import { NavRouteId } from "@/config/app";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { FocalEntityContext } from "@/types/assistant";

interface AssistantViewProps {
  onNavigate?: (route: NavRouteId) => void;
  onStartFocusMinutes?: (minutes: number) => void;
  focusedEntity?: FocalEntityContext;
}

export function AssistantView({
  onNavigate,
  onStartFocusMinutes,
  focusedEntity,
}: AssistantViewProps) {
  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-6">
        <AssistantPanel
          activeRoute="assistant"
          focusedEntity={focusedEntity}
          onNavigate={onNavigate}
          onStartFocusMinutes={onStartFocusMinutes}
        />
      </section>
    </div>
  );
}
