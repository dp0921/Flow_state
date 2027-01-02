"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Minus, Moon, Plus, Sparkles, Wind, X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { formatToolbarDate } from "@/lib/date";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import { OdometerNumber } from "@/components/ui/SpatialPrimitives";

export interface SleepHistoryPoint {
  date: string;
  hours: number;
}

interface SleepSanctuaryModalProps {
  open: boolean;
  onClose: () => void;
  sleepHours: number;
  onChangeHours: (next: number) => void;
  historyDays: SleepHistoryPoint[];
  onOpenBreathe?: () => void;
}

export function SleepSanctuaryModal({
  open,
  onClose,
  sleepHours,
  onChangeHours,
  historyDays,
  onOpenBreathe,
}: SleepSanctuaryModalProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useFocusTrap(containerRef, open, onClose);

  const clamped = Math.min(12, Math.max(0, sleepHours));
  const goalPct = Math.min(100, Math.round((clamped / 8) * 100));
  const isDebt = clamped < 6;
  const isGoalMet = clamped >= 8;

  const deepHrs = (clamped * 0.22).toFixed(1);
  const remHrs = (clamped * 0.24).toFixed(1);
  const coreHrs = (clamped * 0.54).toFixed(1);

  const avgHours =
    historyDays.length > 0
      ? historyDays.reduce((s, d) => s + d.hours, 0) / historyDays.length
      : clamped;

  const activePoint =
    hoveredIdx !== null ? historyDays[hoveredIdx] : historyDays[historyDays.length - 1];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sleep-sanctuary-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#050814]/80 backdrop-blur-md"
          />

          <motion.div
            ref={containerRef}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.9, y: 24, rotateX: 6 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0, rotateX: 0 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 16 }
            }
            transition={SPATIAL_SPRING}
            style={{ transformPerspective: 1100 }}
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 p-5 text-white shadow-[0_32px_90px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] md:p-7"
          >
            {/* Dynamic Sleep-Debt / Aurora Atmospheric Shader Background */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl transition-all duration-1000"
              style={{
                background: isDebt
                  ? "radial-gradient(ellipse 90% 60% at 25% 15%, rgba(217, 119, 6, 0.28), transparent 60%), radial-gradient(ellipse 80% 60% at 80% 80%, rgba(76, 29, 149, 0.35), transparent 60%), linear-gradient(155deg, #16102d 0%, #0d1229 55%, #1c152e 100%)"
                  : isGoalMet
                  ? "radial-gradient(ellipse 85% 60% at 30% 12%, rgba(167, 139, 250, 0.38), transparent 60%), radial-gradient(ellipse 70% 55% at 80% 35%, rgba(56, 189, 248, 0.24), transparent 58%), linear-gradient(155deg, #1c1442 0%, #0f1733 55%, #201342 100%)"
                  : "radial-gradient(ellipse 85% 60% at 30% 15%, rgba(129, 140, 248, 0.28), transparent 60%), linear-gradient(155deg, #181338 0%, #0d142c 60%, #171232 100%)",
              }}
            />

            <div className="relative z-10 space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wider text-violet-200 uppercase">
                    <Sparkles className="h-3 w-3 text-amber-200" />
                    3D Sleep Sanctuary
                  </div>
                  <h2
                    id="sleep-sanctuary-title"
                    className="font-heading mt-2 text-3xl text-white md:text-4xl"
                  >
                    Celestial Rest Observatory
                  </h2>
                  <p className="mt-1 text-xs text-white/70">
                    {isDebt
                      ? "Amber sleep-debt halo active — aim for 7.5–8.0 hours to restore recovery."
                      : isGoalMet
                      ? "Aurora serenity achieved — 100% sleep restoration target met."
                      : "Deep indigo rest balance — close to full aurora restoration."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Sleep Sanctuary"
                  className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Hero Metrics + Quick 15-min Tactile Adjuster */}
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/12 bg-black/20 p-4 backdrop-blur-md sm:grid-cols-12 sm:items-center">
                <div className="flex items-center gap-4 sm:col-span-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200/30 via-violet-400/25 to-indigo-500/20 shadow-[0_0_24px_rgba(253,224,71,0.22)] ring-1 ring-white/20">
                    <Moon className="h-7 w-7 text-amber-100" />
                  </div>
                  <div>
                    <OdometerNumber
                      value={`${clamped.toFixed(2).replace(/\.00$/, ".0").replace(/0$/, "") === clamped.toFixed(1) ? clamped.toFixed(1) : clamped.toFixed(2)} h`}
                      className="font-heading text-4xl text-white"
                    />
                    <p className="tabular-nums mt-1 text-xs text-white/70">
                      Goal: 8h · {goalPct}% Restored
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-7">
                  <span className="tabular-nums mr-auto text-xs text-white/65 sm:mr-2">
                    7d avg: <strong className="text-white">{avgHours.toFixed(1)} h</strong>
                  </span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={TACTILE_SPRING}
                    onClick={() =>
                      onChangeHours(Math.max(0, Math.round((clamped - 0.25) * 4) / 4))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-white/18 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Minus className="h-3.5 w-3.5" />
                    15m
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={TACTILE_SPRING}
                    onClick={() =>
                      onChangeHours(Math.min(12, Math.round((clamped + 0.25) * 4) / 4))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-white/18 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    15m
                  </motion.button>
                </div>
              </div>

              {/* 3D Crystalline 7-Day Sleep Skyline */}
              <div className="rounded-2xl border border-white/12 bg-black/20 p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-xl text-white">
                      7-Day Crystalline Sleep Skyline
                    </h3>
                    <p className="text-[11px] text-white/65">
                      Hover or tap any crystal pillar to inspect duration.
                    </p>
                  </div>
                  {activePoint && (
                    <span className="tabular-nums rounded-full border border-violet-300/30 bg-violet-400/15 px-3 py-1 text-xs font-semibold text-violet-100">
                      {formatToolbarDate(activePoint.date)} · {activePoint.hours.toFixed(1)} h
                    </span>
                  )}
                </div>

                <div
                  className="relative flex h-44 items-end justify-between gap-2 px-2 pt-8 pb-3 sm:gap-4"
                  style={{ perspective: 700 }}
                >
                  {/* 8h target horizon beam */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 left-2 border-t border-dashed border-amber-200/35"
                    style={{ bottom: `${(8 / 10) * 116 + 28}px` }}
                  >
                    <span className="absolute right-0 -top-4 text-[9.5px] font-semibold tracking-wider text-amber-200/75 uppercase">
                      8h Goal
                    </span>
                  </div>

                  {historyDays.map((day, idx) => {
                    const ratio = Math.min(1, Math.max(0.08, day.hours / 10));
                    const heightPx = Math.round(ratio * 116);
                    const debtBar = day.hours < 6;
                    const active = hoveredIdx === idx;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(idx)}
                        onClick={() => onChangeHours(day.hours)}
                        className="group relative flex flex-1 flex-col items-center justify-end gap-2"
                        aria-label={`${formatToolbarDate(day.date)}: ${day.hours.toFixed(1)} hours`}
                      >
                        <motion.div
                          initial={prefersReduced ? false : { height: 6, opacity: 0.4 }}
                          animate={{ height: heightPx, opacity: 1 }}
                          transition={{
                            ...SPATIAL_SPRING,
                            delay: prefersReduced ? 0 : idx * 0.045,
                          }}
                          className="relative w-full max-w-[44px]"
                          style={{
                            transformStyle: "preserve-3d",
                            transform: active
                              ? "rotateX(8deg) rotateY(-12deg) translateY(-4px)"
                              : "rotateX(10deg) rotateY(-18deg)",
                            transition: "transform 260ms cubic-bezier(0.22,1,0.36,1)",
                          }}
                        >
                          {/* Crystal Front Face */}
                          <div
                            className="absolute inset-0 rounded-t-md border border-white/25"
                            style={{
                              background: debtBar
                                ? "linear-gradient(180deg, rgba(251,191,36,0.8) 0%, rgba(124,58,237,0.45) 100%)"
                                : "linear-gradient(180deg, rgba(196,181,253,0.92) 0%, rgba(67,56,202,0.5) 100%)",
                              boxShadow: active
                                ? "0 0 22px rgba(196,181,253,0.55)"
                                : "0 8px 18px rgba(0,0,0,0.45)",
                            }}
                          />
                          {/* Crystal Top Facet */}
                          <div
                            aria-hidden="true"
                            className="absolute -top-2 left-0 right-0 h-2 origin-bottom rounded-t-sm bg-white/40"
                            style={{ transform: "skewX(-36deg)" }}
                          />
                          {/* Crystal Right Extrusion Side */}
                          <div
                            aria-hidden="true"
                            className="absolute top-0 -right-2 bottom-0 w-2 origin-left rounded-tr-sm"
                            style={{
                              background: debtBar
                                ? "linear-gradient(180deg, rgba(180,83,9,0.75) 0%, rgba(46,16,101,0.65) 100%)"
                                : "linear-gradient(180deg, rgba(109,40,217,0.75) 0%, rgba(30,27,75,0.65) 100%)",
                              transform: "skewY(-36deg)",
                            }}
                          />
                        </motion.div>

                        <span className="tabular-nums text-[10px] font-medium text-white/70 group-hover:text-white">
                          {formatToolbarDate(day.date).split(" ").slice(0, 2).join(" ")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layered Deep / REM / Core Sleep Stage Ribbons */}
              <div className="rounded-2xl border border-white/12 bg-black/20 p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-xl text-white">
                    Estimated Sleep Architecture
                  </h3>
                  <div className="flex flex-wrap gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-indigo-200">
                      <span className="h-2 w-2 rounded-full bg-indigo-400" />
                      Deep {deepHrs}h
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-fuchsia-200">
                      <span className="h-2 w-2 rounded-full bg-fuchsia-400" />
                      REM {remHrs}h
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sky-200">
                      <span className="h-2 w-2 rounded-full bg-sky-300" />
                      Core {coreHrs}h
                    </span>
                  </div>
                </div>

                <svg
                  viewBox="0 0 600 96"
                  className="h-24 w-full overflow-visible"
                  role="img"
                  aria-label={`Sleep architecture ribbons: Deep ${deepHrs}h, REM ${remHrs}h, Core ${coreHrs}h`}
                >
                  <defs>
                    <linearGradient id="ribbon-deep" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#818cf8" stopOpacity="0.25" />
                    </linearGradient>
                    <linearGradient id="ribbon-rem" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#d946ef" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#a855f7" stopOpacity="0.3" />
                    </linearGradient>
                    <linearGradient id="ribbon-core" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.35" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,48 C80,22 140,72 220,40 C310,12 390,64 470,32 C530,10 560,36 600,26 L600,90 L0,90 Z"
                    fill="url(#ribbon-core)"
                  />
                  <path
                    d="M0,62 C70,40 135,76 215,52 C300,28 380,76 465,44 C525,24 565,54 600,40 L600,90 L0,90 Z"
                    fill="url(#ribbon-rem)"
                  />
                  <path
                    d="M0,74 C85,54 150,82 245,62 C330,44 415,82 510,58 C550,48 580,62 600,56 L600,90 L0,90 Z"
                    fill="url(#ribbon-deep)"
                  />
                </svg>
              </div>

              {/* Bridge to 4–4–6 Breathe Recovery */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-300/25 bg-teal-500/12 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Wind className="h-5 w-5 text-teal-200" />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Wind-Down Recovery Bridge
                    </p>
                    <p className="text-[11px] text-teal-100/80">
                      Pair your evening routine with a 4–4–6 volumetric lotus breath session.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBreathe?.();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400/25 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-teal-200/35 hover:bg-teal-400/35"
                >
                  <Wind className="h-3.5 w-3.5" />
                  Open 4–4–6 Breathe
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
