"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { TACTILE_SPRING } from "@/lib/spatial/springs";
import { GlassCard } from "@/components/ui/SpatialPrimitives";

type BreathPhase = "idle" | "inhale" | "hold" | "exhale";

const PHASE_CONFIG: Record<
  Exclude<BreathPhase, "idle">,
  { label: string; seconds: number; next: Exclude<BreathPhase, "idle">; scale: number }
> = {
  inhale: { label: "Inhale", seconds: 4, next: "hold", scale: 1.24 },
  hold: { label: "Hold", seconds: 4, next: "exhale", scale: 1.24 },
  exhale: { label: "Exhale", seconds: 6, next: "inhale", scale: 0.84 },
};

/**
 * 3D Volumetric Expanding Lotus Sphere for 4–4–6 breathing cadence.
 */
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
    : "500ms";

  return (
    <GlassCard
      glowRgb="94, 234, 212"
      className="h-full p-4 md:p-5"
      style={{
        background:
          "radial-gradient(ellipse 90% 75% at 50% 45%, rgba(45,212,191,0.22), transparent 65%), var(--habit-tile-1)",
      }}
    >
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-baseline justify-between">
          <h3 className="font-heading text-xl text-white">Breathe</h3>
          <span className="text-[11px] text-white/75">4-4-6 cadence</span>
        </div>

        <div
          className="my-3 flex items-center justify-center py-3"
          style={{ perspective: 700 }}
        >
          <div
            className="relative flex h-40 w-40 items-center justify-center ease-in-out"
            style={{
              transform: `scale(${activeScale}) ${
                phase === "hold" && !reducedMotion ? "rotateZ(12deg)" : "rotateZ(0deg)"
              }`,
              transformStyle: "preserve-3d",
              transitionProperty: "transform",
              transitionDuration,
            }}
          >
            {/* Outer radial bloom aura */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-full blur-xl transition-opacity duration-1000"
              style={{
                background:
                  "radial-gradient(circle, rgba(94,234,212,0.5) 0%, rgba(20,184,166,0.08) 68%, transparent 100%)",
                opacity: phase === "idle" ? 0.35 : 0.9,
              }}
            />

            {/* Back petal ring (deeper Z layer) */}
            {Array.from({ length: 8 }, (_, idx) => (
              <span
                key={`outer-${idx}`}
                aria-hidden="true"
                className="absolute h-20 w-20 rounded-full border border-teal-200/25 bg-gradient-to-br from-teal-200/25 to-emerald-500/10 shadow-[inset_0_1px_10px_rgba(255,255,255,0.22)]"
                style={{
                  transform: `rotate(${idx * 45 + 22.5}deg) translateY(-19px) translateZ(-12px)`,
                }}
              />
            ))}

            {/* Front volumetric petal ring */}
            {Array.from({ length: 8 }, (_, idx) => (
              <span
                key={`inner-${idx}`}
                aria-hidden="true"
                className="absolute h-16 w-16 rounded-full border border-cyan-100/35 bg-gradient-to-br from-white/22 via-teal-300/20 to-teal-900/20 backdrop-blur-xs"
                style={{
                  transform: `rotate(${idx * 45}deg) translateY(-13px) translateZ(12px)`,
                }}
              />
            ))}

            {/* Luminous central core sphere */}
            <div
              className="relative z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border border-white/40 text-center shadow-[0_0_24px_rgba(94,234,212,0.45),inset_0_2px_6px_rgba(255,255,255,0.45)]"
              style={{
                background:
                  "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45), rgba(20,184,166,0.42) 55%, rgba(15,23,42,0.65) 100%)",
              }}
            >
              <p className="text-xs font-semibold text-white">
                {phase === "idle" ? "Begin" : PHASE_CONFIG[phase].label}
              </p>
              {phase !== "idle" && (
                <p className="tabular-nums text-[11px] font-medium text-teal-100">
                  {secondsLeft}s
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.94 }}
            transition={TACTILE_SPRING}
            onClick={handleToggle}
            className="rounded-xl border border-white/25 bg-slate-900/45 px-5 py-1.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-slate-900/70"
          >
            {phase === "idle" ? "Start" : "Stop"}
          </motion.button>
        </div>
      </div>
    </GlassCard>
  );
}
