"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import { WaterUnit } from "@/types/planner";
import { GlassCard, OdometerNumber } from "@/components/ui/SpatialPrimitives";

interface WaterWidgetProps {
  glasses: number;
  goal: number;
  unit: WaterUnit;
  onChangeGlasses: (next: number) => void;
  compact?: boolean;
}

const BUBBLES = [
  { cx: 28, r: 1.5, delay: "0s" },
  { cx: 44, r: 1.2, delay: "0.7s" },
  { cx: 52, r: 1.6, delay: "1.35s" },
  { cx: 36, r: 1.1, delay: "1.8s" },
];

export function WaterWidget({
  glasses,
  goal,
  unit,
  onChangeGlasses,
  compact = false,
}: WaterWidgetProps) {
  const prefersReduced = useReducedMotion();
  const [pourKey, setPourKey] = useState(0);

  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, Math.max(0, glasses / safeGoal));
  const totalAmount =
    unit === "oz" ? Math.round(glasses * 8.45) : glasses * 250;
  const unitLabel = unit === "oz" ? "oz" : "ml";

  // SVG glass interior runs from y=14 (top) to y=84 (bottom), height=70
  const fillHeight = Math.round(ratio * 66);
  const fillY = 82 - fillHeight;

  const handleAdd = () => {
    setPourKey((k) => k + 1);
    onChangeGlasses(glasses + 1);
  };

  return (
    <GlassCard
      glowRgb="103, 232, 249"
      className="h-full p-4 md:p-5"
    >
      <div className="flex h-full flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-heading text-xl text-[var(--text-primary)]">
              Water
            </h3>
            <span className="inline-flex items-baseline gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <OdometerNumber value={`${totalAmount}`} />
              <span>{unitLabel}</span>
            </span>
          </div>
          <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
            {glasses} / {safeGoal} glasses
          </p>
        </div>

        <div
          className={`my-2 flex items-center justify-center ${
            compact ? "py-1" : "py-2"
          }`}
        >
          <motion.button
            type="button"
            onClick={handleAdd}
            whileHover={prefersReduced ? undefined : { scale: 1.05, y: -2 }}
            whileTap={prefersReduced ? undefined : { scale: 0.95 }}
            transition={TACTILE_SPRING}
            title="Tap glass to pour +1 glass of water"
            aria-label={`Water intake ${glasses} of ${safeGoal} glasses — click to add a glass`}
            className="rounded-2xl p-1"
          >
            <svg
              width={compact ? 78 : 92}
              height={compact ? 94 : 108}
              viewBox="0 0 80 96"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="water-glass-clip-3d">
                  <path d="M16 12 H64 L57 84 C56.5 87 54 89 51 89 H29 C26 89 23.5 87 23 84 L16 12 Z" />
                </clipPath>
                <linearGradient
                  id="water-liquid-3d"
                  x1="0"
                  y1="0"
                  x2="0.4"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.92" />
                  <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.96" />
                </linearGradient>
                <linearGradient
                  id="glass-cylinder-sheen"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="0"
                >
                  <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                  <stop offset="18%" stopColor="rgba(255,255,255,0.03)" />
                  <stop offset="76%" stopColor="rgba(255,255,255,0.02)" />
                  <stop offset="92%" stopColor="rgba(186,230,253,0.18)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
                </linearGradient>
              </defs>

              {/* Soft ambient shadow under cylindrical glass */}
              <ellipse
                cx="40"
                cy="92"
                rx="20"
                ry="2.8"
                fill="rgba(2,6,23,0.45)"
              />

              {/* Dark translucent glass shell */}
              <path
                d="M16 12 H64 L57 84 C56.5 87 54 89 51 89 H29 C26 89 23.5 87 23 84 L16 12 Z"
                fill="rgba(7, 13, 27, 0.72)"
                stroke="rgba(255,255,255,0.26)"
                strokeWidth="1.6"
              />

              {/* Animated pouring stream on + Add a glass */}
              <AnimatePresence>
                {pourKey > 0 && !prefersReduced && (
                  <motion.line
                    key={`pour-${pourKey}`}
                    x1="40"
                    y1="0"
                    x2="40"
                    y2={Math.max(14, fillY + 4)}
                    stroke="#a5f3fc"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    initial={{ opacity: 0.9, pathLength: 0 }}
                    animate={{ opacity: [0.9, 0.85, 0], pathLength: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                  />
                )}
              </AnimatePresence>

              {/* Sloshing liquid interior */}
              <g clipPath="url(#water-glass-clip-3d)">
                <motion.g
                  animate={{ y: fillY }}
                  transition={SPATIAL_SPRING}
                >
                  {/* Scrolling wave meniscus */}
                  <g className={prefersReduced ? "" : "water-wave-track"}>
                    <path
                      d="M0 2 Q10 -2.5 20 2 T40 2 T60 2 T80 2 T100 2 T120 2 T140 2 T160 2 V90 H0 Z"
                      fill="url(#water-liquid-3d)"
                    />
                  </g>

                  {/* Caustic top-surface specular highlight */}
                  {fillHeight > 4 && (
                    <ellipse
                      cx="40"
                      cy="2"
                      rx="23"
                      ry="2.8"
                      fill="rgba(224, 242, 254, 0.65)"
                    />
                  )}

                  {/* Rising bubbles */}
                  {fillHeight > 12 &&
                    !prefersReduced &&
                    BUBBLES.map((b, idx) => (
                      <circle
                        key={`${idx}-${pourKey}`}
                        cx={b.cx}
                        cy={Math.min(58, fillHeight - 6)}
                        r={b.r}
                        fill="rgba(224, 242, 254, 0.72)"
                        className="bubble-rise"
                        style={{ animationDelay: b.delay }}
                      />
                    ))}
                </motion.g>

                {/* Vertical specular cylindrical reflection */}
                <path
                  d="M16 12 H64 L57 84 C56.5 87 54 89 51 89 H29 C26 89 23.5 87 23 84 L16 12 Z"
                  fill="url(#glass-cylinder-sheen)"
                />
                <rect
                  x="22"
                  y="18"
                  width="3.2"
                  height="58"
                  rx="1.6"
                  fill="rgba(255,255,255,0.2)"
                />
              </g>

              {/* Top glass rim highlight */}
              <ellipse
                cx="40"
                cy="12"
                rx="24"
                ry="3.1"
                fill="rgba(255,255,255,0.08)"
                stroke="rgba(255,255,255,0.36)"
                strokeWidth="1.3"
              />
            </svg>
          </motion.button>
        </div>

        <div className="flex items-center justify-center gap-2">
          <motion.button
            type="button"
            whileTap={prefersReduced ? undefined : { scale: 0.92 }}
            transition={TACTILE_SPRING}
            onClick={() => onChangeGlasses(glasses - 1)}
            disabled={glasses <= 0}
            aria-label="Remove one glass of water"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 disabled:opacity-35"
          >
            <Minus className="h-3.5 w-3.5" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={prefersReduced ? undefined : { scale: 0.95 }}
            transition={TACTILE_SPRING}
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-xl border border-cyan-300/25 bg-cyan-400/12 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-cyan-400/20"
          >
            <Plus className="h-3.5 w-3.5 text-cyan-300" />
            <span>Add a glass</span>
          </motion.button>
        </div>
      </div>
    </GlassCard>
  );
}
