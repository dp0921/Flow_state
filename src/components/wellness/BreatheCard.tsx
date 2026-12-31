"use client";

import { useEffect, useState } from "react";

type BreathPhase = "idle" | "inhale" | "hold" | "exhale";

const PHASE_CONFIG: Record<
  Exclude<BreathPhase, "idle">,
  { label: string; seconds: number; next: Exclude<BreathPhase, "idle">; scale: number }
> = {
  inhale: { label: "Inhale", seconds: 4, next: "hold", scale: 1.18 },
  hold: { label: "Hold", seconds: 4, next: "exhale", scale: 1.18 },
  exhale: { label: "Exhale", seconds: 6, next: "inhale", scale: 0.86 },
};

export function BreatheCard() {
  const [phase, setPhase] = useState<BreathPhase>("idle");
  const [secondsLeft, setSecondsLeft] = useState<number>(4);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (phase === "idle") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        const currentCfg = PHASE_CONFIG[phase];
        const nextPhase = currentCfg.next;
        setPhase(nextPhase);
        return PHASE_CONFIG[nextPhase].seconds;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  const handleToggle = () => {
    if (phase === "idle") {
      setPhase("inhale");
      setSecondsLeft(PHASE_CONFIG.inhale.seconds);
    } else {
      setPhase("idle");
      setSecondsLeft(4);
    }
  };

  const activeScale =
    reducedMotion || phase === "idle" ? 1 : PHASE_CONFIG[phase].scale;
  const transitionDuration = reducedMotion
    ? "0ms"
    : phase === "inhale"
    ? "4000ms"
    : phase === "exhale"
    ? "6000ms"
    : "400ms";

  return (
    <section
      className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-4 md:p-5"
      style={{ backgroundColor: "var(--habit-tile-1)" }}
    >
      <div className="flex items-baseline justify-between">
        <h3 className="font-heading text-xl text-white">Breathe</h3>
        <span className="text-[11px] text-white/75">4-4-6 cadence</span>
      </div>

      <div className="my-4 flex items-center justify-center py-2">
        <div
          className="relative flex h-36 w-36 items-center justify-center ease-in-out"
          style={{
            transform: `scale(${activeScale})`,
            transitionProperty: "transform",
            transitionDuration,
          }}
        >
          {/* 8 overlapping translucent petals */}
          {Array.from({ length: 8 }, (_, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="absolute h-20 w-20 rounded-full bg-teal-300/18 ring-1 ring-teal-200/20"
              style={{
                transform: `rotate(${idx * 45}deg) translateY(-16px)`,
              }}
            />
          ))}
          <div className="relative z-10 text-center">
            <p className="text-sm font-semibold text-white">
              {phase === "idle" ? "Begin" : PHASE_CONFIG[phase].label}
            </p>
            {phase !== "idle" && (
              <p className="tabular-nums text-xs text-teal-100">{secondsLeft}s</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleToggle}
          className="rounded-xl border border-white/20 bg-slate-900/40 px-5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900/65"
        >
          {phase === "idle" ? "Start" : "Stop"}
        </button>
      </div>
    </section>
  );
}
