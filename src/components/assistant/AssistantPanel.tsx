"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Activity,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { NavRouteId } from "@/config/app";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import {
  InlineImagePayload,
  routeAssistantInput,
} from "@/lib/ai/assistantRouter";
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
  const prefersReduced = useReducedMotion();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [batchCards, setBatchCards] = useState<AssistantBatchCard[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<InlineImagePayload | null>(
    null
  );
  const imageInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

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

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (mode === "offline_only") {
      setVoiceStatus("Cloud image extraction is disabled in Offline Only mode.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) return;
      setAttachedImage({
        mimeType: file.type,
        data: result.slice(commaIdx + 1),
        fileName: file.name,
      });
      if (!input.trim()) {
        setInput(
          /(book|cover)/i.test(file.name)
            ? "Add this book to my Bookshelf"
            : "Extract expense from this receipt"
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceCapture = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceStatus("Web Speech voice capture is unavailable in this browser.");
      return;
    }
    setVoiceStatus(null);
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        parts.push(ev.results[i][0]?.transcript ?? "");
      }
      setInput(parts.join(" ").trim());
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceStatus("Voice capture stopped — check microphone permission.");
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSend = async (raw: string) => {
    const text = raw.trim();
    const pendingImg = attachedImage;
    if ((!text && !pendingImg) || busy) return;

    const promptText =
      text ||
      (pendingImg ? `Analyze uploaded image (${pendingImg.fileName || "photo"})` : "");

    setInput("");
    setAttachedImage(null);
    setVoiceStatus(null);
    planner.appendAssistantMessage("user", promptText);
    setBusy(true);

    try {
      const snapshot = buildWorkspaceContextSnapshot(
        planner,
        activeRoute,
        focusedEntity
      );
      const card = await routeAssistantInput({
        input: promptText,
        mode,
        contextSnapshot: snapshot,
        planner,
        image: pendingImg ?? undefined,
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
          <div className="flex items-center gap-2.5">
            {/* Living 3D liquid-amber orb emblem */}
            <motion.span
              aria-hidden="true"
              animate={
                prefersReduced
                  ? undefined
                  : busy || listening
                  ? { scale: [1, 1.18, 1], filter: ["brightness(1)", "brightness(1.35)", "brightness(1)"] }
                  : { scale: 1 }
              }
              transition={
                busy || listening
                  ? { repeat: Infinity, duration: 1.2, ease: "easeInOut" }
                  : SPATIAL_SPRING
              }
              className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full shadow-[0_0_20px_rgba(245,158,11,0.55),inset_0_2px_4px_rgba(255,255,255,0.55)] ${
                prefersReduced ? "" : "liquid-orb-morph"
              }`}
              style={{
                background: listening
                  ? "radial-gradient(circle at 35% 30%, #fef08a 0%, #ef4444 55%, #7c2d12 100%)"
                  : "radial-gradient(circle at 35% 30%, #fef3c7 0%, #f59e0b 52%, #b45309 100%)",
              }}
            >
              <span className="h-2 w-2 rounded-full bg-white/80 blur-[1px]" />
            </motion.span>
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
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          return (
            <motion.div
              key={msg.id}
              initial={prefersReduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPATIAL_SPRING, delay: prefersReduced ? 0 : Math.min(0.18, idx * 0.02) }}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  isUser
                    ? "bg-[var(--accent-primary)] font-medium text-white shadow-[0_6px_16px_-6px_rgba(67,98,195,0.65)]"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Suggestion Chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {dynamicPrompts.map((chip) => (
          <motion.button
            key={chip}
            type="button"
            whileHover={prefersReduced ? undefined : { y: -2, scale: 1.02 }}
            whileTap={prefersReduced ? undefined : { scale: 0.95 }}
            transition={TACTILE_SPRING}
            onClick={() => void handleSend(chip)}
            className="max-w-full truncate rounded-full border border-[var(--border-subtle)] bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-soft)] hover:text-[var(--text-primary)]"
          >
            {chip}
          </motion.button>
        ))}
      </div>

      {/* Multimodal Status / Attached Image Preview */}
      {(voiceStatus || attachedImage) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
          <span>
            {attachedImage
              ? `Attached: ${attachedImage.fileName || "image"}`
              : voiceStatus}
          </span>
          {attachedImage && (
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="rounded p-0.5 text-[var(--text-muted)] hover:bg-white/10"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Input Bar (supports drag-and-drop image, push-to-talk voice, and text) */}
      <form
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) void handleImageFile(file);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(input);
        }}
        className="mt-3 flex items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void handleImageFile(f);
          }}
          className="hidden"
          aria-label="Upload receipt or book cover image"
        />
        <button
          type="button"
          onClick={toggleVoiceCapture}
          aria-pressed={listening}
          aria-label={listening ? "Stop voice dictation" : "Start voice dictation"}
          title="Push-to-talk voice capture (on-device Web Speech API)"
          className={`inline-flex shrink-0 items-center justify-center rounded-xl border p-2 transition-colors ${
            listening
              ? "border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse"
              : "border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] hover:bg-white/10"
          }`}
        >
          {listening ? (
            <MicOff className="h-3.5 w-3.5" />
          ) : (
            <Mic className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          disabled={mode === "offline_only"}
          onClick={() => imageInputRef.current?.click()}
          aria-label="Attach receipt or book cover photo"
          title={
            mode === "offline_only"
              ? "Image capture disabled in Offline Only mode"
              : "Attach receipt or book cover image"
          }
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:bg-white/10 disabled:opacity-35"
        >
          <ImagePlus className="h-3.5 w-3.5" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask, dictate, or drop a receipt..."
          aria-label="Hybrid AI assistant command"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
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
