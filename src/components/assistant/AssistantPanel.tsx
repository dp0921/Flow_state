"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { NavRouteId } from "@/config/app";
import { routeAssistantInput } from "@/lib/ai/assistantRouter";
import {
  buildWorkspaceContextSnapshot,
  computeSystemInsights,
} from "@/lib/ai/contextSnapshot";
import { useActivePlanner } from "@/store/PlannerContext";
import {
  AssistantBatchCard,
  AssistantPrivacyMode,
  FocalEntityContext,
} from "@/types/assistant";

interface AssistantPanelProps {
  activeRoute: NavRouteId;
  focusedEntity?: FocalEntityContext;
  onNavigate?: (route: NavRouteId) => void;
  onStartFocusMinutes?: (minutes: number) => void;
  compact?: boolean;
}

const MODE_LABELS: Record<AssistantPrivacyMode, string> = {
  offline_only: "Offline Only",
  privacy_proxy: "Privacy Proxy",
  byok: "BYOK Gemini",
};

const QUICK_PROMPTS = [
  "Plan my day",
  "Mood 5",
  "Buy oat milk",
  "Just finished a 40m run, spent ₹320 on smoothies, move my deep work to 4pm, and buy bananas",
];

export function AssistantPanel({
  activeRoute,
  focusedEntity,
  onNavigate,
  onStartFocusMinutes,
  compact = false,
}: AssistantPanelProps) {
  const planner = useActivePlanner();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [batchCards, setBatchCards] = useState<AssistantBatchCard[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const mode: AssistantPrivacyMode =
    planner.settings.assistantPrivacyMode ?? "privacy_proxy";
  const messages = planner.assistantMessages ?? [];

  const insights = useMemo(() => computeSystemInsights(planner), [planner]);

  // Tick 1s while any batch card still has an active 10s Undo countdown
  const hasActiveUndo = batchCards.some(
    (c) => !c.undone && c.undoExpiresAt && c.undoExpiresAt > nowMs
  );

  useEffect(() => {
    if (!hasActiveUndo) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [hasActiveUndo]);

  const handleSend = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;

    setInput("");
    planner.appendAssistantMessage("user", text);
    setBusy(true);

    try {
      const snapshot = buildWorkspaceContextSnapshot(
        planner,
        activeRoute,
        focusedEntity
      );
      const card = await routeAssistantInput({
        input: text,
        mode,
        contextSnapshot: snapshot,
        planner,
        onNavigate,
        onStartFocusMinutes,
      });

      planner.appendAssistantMessage("assistant", card.reply);
      if (card.mutations.length > 0) {
        setBatchCards((prev) => [card, ...prev.slice(0, 7)]);
        setNowMs(Date.now());
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBatchUndo = (card: AssistantBatchCard) => {
    if (!card.previousPayload || card.undone) return;
    if (card.undoExpiresAt && Date.now() > card.undoExpiresAt) return;
    planner.replaceAllData(card.previousPayload);
    setBatchCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, undone: true } : c))
    );
    planner.appendAssistantMessage(
      "assistant",
      `Rolled back ${card.mutations.length} action${
        card.mutations.length === 1 ? "" : "s"
      } to previous IndexedDB state.`
    );
  };

  const dynamicPrompts = focusedEntity
    ? [`Break ${focusedEntity.title} into 4 milestones`, ...QUICK_PROMPTS.slice(0, 3)]
    : QUICK_PROMPTS;

  return (
    <div className="flex h-full flex-col">
      {/* Header / Privacy & Context Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-[var(--accent-soft)]" />
            <h2 className="font-heading text-xl text-[var(--text-primary)]">
              Hybrid AI Assistant
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white/5 px-2 py-0.5 text-[var(--status-success)]">
              {mode === "offline_only" ? (
                <ShieldCheck className="h-3 w-3" />
              ) : (
                <Shield className="h-3 w-3 text-[var(--accent-soft)]" />
              )}
              {MODE_LABELS[mode]}
            </span>

            {focusedEntity ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-soft)]/35 bg-[var(--accent-primary)]/15 px-2 py-0.5 text-[var(--text-primary)]">
                Context: {focusedEntity.type} · {focusedEntity.title}
              </span>
            ) : (
              <span className="rounded-full border border-[var(--border-subtle)] bg-white/[0.03] px-2 py-0.5">
                Route: /{activeRoute}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            planner.clearAssistantMessages();
            setBatchCards([]);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-white/10"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>

      {/* Proactive System Intelligence Banner */}
      {(insights.lowEnergyWarning || insights.correlationHint) && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
          {insights.energyAdvice && (
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-start gap-1.5">
                <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{insights.energyAdvice}</span>
              </span>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("wellness")}
                  className="shrink-0 rounded-lg border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-100 hover:bg-amber-400/25"
                >
                  4-4-6 Breathe
                </button>
              )}
            </div>
          )}
          {insights.correlationHint && (
            <p className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Sparkles className="h-3 w-3 shrink-0 text-[var(--accent-soft)]" />
              <span>{insights.correlationHint}</span>
            </p>
          )}
        </div>
      )}

      {/* Batch Action Summary Cards with 10s Undo */}
      {batchCards.length > 0 && (
        <div className="mt-3 space-y-2">
          {batchCards.slice(0, 2).map((card) => {
            const secsLeft = card.undoExpiresAt
              ? Math.max(0, Math.ceil((card.undoExpiresAt - nowMs) / 1000))
              : 0;
            const canUndo =
              Boolean(card.previousPayload) && !card.undone && secsLeft > 0;
            return (
              <div
                key={card.id}
                className="rounded-xl border border-[var(--accent-soft)]/35 bg-[var(--bg-input)] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" />
                    Executed {card.mutations.length} action
                    {card.mutations.length === 1 ? "" : "s"}
                  </span>

                  {card.undone ? (
                    <span className="text-[10.5px] text-[var(--text-muted)]">
                      Rolled back ✓
                    </span>
                  ) : canUndo ? (
                    <button
                      type="button"
                      onClick={() => handleBatchUndo(card)}
                      className="tabular-nums inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-200 hover:bg-amber-500/25"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Undo ({secsLeft}s)
                    </button>
                  ) : null}
                </div>

                <ul className="mt-2 space-y-1 text-[11px] text-[var(--text-secondary)]">
                  {card.mutations.map((m, idx) => (
                    <li key={`${card.id}-${idx}`} className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-soft)]" />
                      <span>{m.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Message Thread */}
      <div
        className={`mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1 ${
          compact ? "min-h-[180px]" : "max-h-[380px] min-h-[240px]"
        }`}
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  isUser
                    ? "bg-[var(--accent-primary)] font-medium text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* Suggestion Chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {dynamicPrompts.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => void handleSend(chip)}
            className="max-w-full truncate rounded-full border border-[var(--border-subtle)] bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-soft)] hover:text-[var(--text-primary)]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(input);
        }}
        className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything or combine multiple actions..."
          aria-label="Hybrid AI assistant command"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          Send
        </button>
      </form>
    </div>
  );
}
