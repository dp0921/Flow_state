"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { DETENT_SPRING, ORBIT_SPRING, SPATIAL_SPRING } from "@/lib/spatial/springs";
import { OdometerNumber } from "@/components/ui/SpatialPrimitives";
import {
  SleepHistoryPoint,
  SleepSanctuaryModal,
} from "@/components/wellness/SleepSanctuaryModal";

interface SleepWidgetProps {
  sleepHours: number;
  onChangeHours: (next: number) => void;
  historyDays?: SleepHistoryPoint[];
  onOpenBreathe?: () => void;
}

const MAX_ARC_HOURS = 10;
const TARGET_HOURS = 8;

const STAR_LAYERS = [
  // Far slow layer
  [
    { x: 18, y: 18, r: 0.9, o: 0.45 },
    { x: 52, y: 10, r: 1.0, o: 0.5 },
    { x: 128, y: 14, r: 0.85, o: 0.42 },
    { x: 162, y: 24, r: 1.0, o: 0.48 },
    { x: 95, y: 8, r: 0.8, o: 0.4 },
  ],
  // Mid layer
  [
    { x: 30, y: 38, r: 1.2, o: 0.62 },
    { x: 146, y: 40, r: 1.15, o: 0.58 },
    { x: 74, y: 18, r: 1.1, o: 0.52 },
  ],
  // Near bright layer
  [
    { x: 42, y: 22, r: 1.4, o: 0.82 },
    { x: 122, y: 22, r: 1.35, o: 0.78 },
  ],
];

/**
 * Flagship 4-layer 3D Celestial Observatory Sleep card:
 * Z0: Parallax nebula + 3-speed starfield + sleep-debt/aurora shift
 * Z+1: Mechanical odometer digit roll + tactile 3D -/+ glass pills
 * Z+2: Beveled frosted-glass torus arc with Deep / REM / Core ribbons
 * Z+3: Directly draggable luminous 3D moon orb with 15-min magnetic detents
 */
export function SleepWidget({
  sleepHours,
  onChangeHours,
  historyDays = [],
  onOpenBreathe,
}: SleepWidgetProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const clamped = Math.min(12, Math.max(0, sleepHours));
  const ratio = Math.min(1, Math.max(0, clamped / MAX_ARC_HOURS));
  const targetRatio = Math.min(100, Math.round((clamped / TARGET_HOURS) * 100));
  const isDebt = clamped < 6;
  const isAurora = clamped >= 8;

  // Dome 3D tilt & 3-speed parallax motion values
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const parallaxX = useSpring(tiltYRaw, SPATIAL_SPRING);
  const parallaxY = useSpring(tiltXRaw, SPATIAL_SPRING);
  const starFarX = useTransform(parallaxX, (v) => v * 0.45);
  const starFarY = useTransform(parallaxY, (v) => v * 0.45);
  const starMidX = useTransform(parallaxX, (v) => v * 0.9);
  const starMidY = useTransform(parallaxY, (v) => v * 0.9);
  const starNearX = useTransform(parallaxX, (v) => v * 1.4);
  const starNearY = useTransform(parallaxY, (v) => v * 1.4);
  const starTransforms = [
    { x: starFarX, y: starFarY },
    { x: starMidX, y: starMidY },
    { x: starNearX, y: starNearY },
  ];
  const rotateX = useSpring(tiltXRaw, ORBIT_SPRING);
  const rotateY = useSpring(tiltYRaw, ORBIT_SPRING);

  // Arc geometry (wider dome viewBox 0 0 184 106)
  const cx = 92;
  const cy = 88;
  const r = 64;
  const angleRad = Math.PI * (1 - ratio);
  const orbX = cx + r * Math.cos(angleRad);
  const orbY = cy - r * Math.sin(angleRad);
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - ratio);

  // Stage ribbons along the arc progress (visual accent layers)
  const deepLen = arcLength * ratio * 0.34;
  const remLen = arcLength * ratio * 0.3;

  const snapAndUpdate = (nextRaw: number) => {
    const snapped = Math.min(12, Math.max(0, Math.round(nextRaw * 4) / 4));
    if (snapped !== sleepHours) {
      onChangeHours(snapped);
      setRippleKey((k) => k + 1);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(4);
        } catch {
          // Ignore unsupported haptic environments
        }
      }
    }
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * 184;
    const py = ((clientY - rect.top) / rect.height) * 106;
    const dx = px - cx;
    const dy = cy - py;
    // Clamp to upper semicircle
    const safeDy = Math.max(0, dy);
    let theta = Math.atan2(safeDy, dx); // 0 right -> PI left
    if (theta < 0) theta = dx < 0 ? Math.PI : 0;
    const nextRatio = Math.min(1, Math.max(0, 1 - theta / Math.PI));
    snapAndUpdate(nextRatio * MAX_ARC_HOURS);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltYRaw.set(nx * 8);
    tiltXRaw.set(-ny * 8);
  };

  const handleCardLeave = () => {
    tiltXRaw.set(0);
    tiltYRaw.set(0);
  };

  const displayHours =
    Math.abs(clamped * 2 - Math.round(clamped * 2)) < 0.01
      ? `${clamped.toFixed(1)} h`
      : `${clamped.toFixed(2)} h`;

  const effectiveHistory: SleepHistoryPoint[] =
    historyDays.length > 0
      ? historyDays
      : [{ date: "2027-01-01", hours: clamped }];

  return (
    <>
      <motion.div
        ref={cardRef}
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardLeave}
        style={{
          transformPerspective: prefersReduced ? undefined : 900,
          rotateX: prefersReduced ? 0 : rotateX,
          rotateY: prefersReduced ? 0 : rotateY,
          transformStyle: prefersReduced ? undefined : "preserve-3d",
          background: isDebt
            ? "radial-gradient(ellipse 95% 70% at 50% 85%, rgba(217, 119, 6, 0.25), transparent 62%), radial-gradient(ellipse 75% 65% at 15% 15%, rgba(109, 40, 217, 0.26), transparent 60%), var(--card-sleep)"
            : isAurora
            ? "radial-gradient(ellipse 90% 70% at 25% 10%, rgba(167, 139, 250, 0.42), transparent 60%), radial-gradient(ellipse 80% 65% at 85% 30%, rgba(56, 189, 248, 0.25), transparent 60%), #2c2158"
            : "radial-gradient(ellipse 85% 65% at 30% 15%, rgba(129, 140, 248, 0.28), transparent 60%), var(--card-sleep)",
        }}
        className="obsidian-glass relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-4 transition-colors duration-700 md:p-5"
      >
        {/* Z 0: Nebula Drift + Rising Stardust (Aurora goal met) */}
        {isAurora && !prefersReduced && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { left: "18%", delay: "0s" },
              { left: "42%", delay: "1.3s" },
              { left: "68%", delay: "0.7s" },
              { left: "84%", delay: "2.1s" },
            ].map((p, i) => (
              <span
                key={i}
                className="stardust-float absolute bottom-4 h-1.5 w-1.5 rounded-full bg-violet-200/80 shadow-[0_0_8px_rgba(221,214,254,0.9)]"
                style={{ left: p.left, animationDelay: p.delay }}
              />
            ))}
          </div>
        )}

        {/* Header Row */}
        <div
          className="relative z-10 flex items-start justify-between gap-2"
          style={prefersReduced ? undefined : { transform: "translateZ(14px)" }}
        >
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="group text-left"
            title="Expand 3D Sleep Sanctuary"
          >
            <div className="flex items-center gap-1.5">
              <h3 className="font-heading text-xl text-white">Sleep</h3>
              <Maximize2 className="h-3 w-3 text-white/45 transition-transform group-hover:scale-110 group-hover:text-amber-200" />
            </div>
            <p className="mt-0.5 text-[11px] text-white/75">
              {isDebt
                ? "Amber debt · tap to expand"
                : isAurora
                ? "Aurora goal met ✨"
                : "Last night · drag moon"}
            </p>
          </button>

          <div className="flex items-center gap-1">
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.9 }}
              transition={DETENT_SPRING}
              onClick={() => snapAndUpdate(clamped - 0.5)}
              aria-label="Decrease sleep hours"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/18 bg-white/10 text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-white/20"
            >
              <Minus className="h-3 w-3" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.9 }}
              transition={DETENT_SPRING}
              onClick={() => snapAndUpdate(clamped + 0.5)}
              aria-label="Increase sleep hours"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/18 bg-white/10 text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-white/20"
            >
              <Plus className="h-3 w-3" />
            </motion.button>
          </div>
        </div>

        {/* Z+2 / Z+3: 3D Orbital Torus Arc & Draggable Moon Orb */}
        <div
          className="relative z-10 my-1 flex flex-col items-center justify-center"
          style={prefersReduced ? undefined : { transform: "translateZ(24px)" }}
        >
          <svg
            ref={svgRef}
            width="184"
            height="106"
            viewBox="0 0 184 106"
            fill="none"
            className={`touch-none select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            aria-label={`Sleep duration ${clamped} hours — drag moon orb to adjust`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <defs>
              <filter id="moon-glow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="torus-rim" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={isDebt ? "#fbbf24" : "#818cf8"} />
                <stop offset="52%" stopColor="#c4b5fd" />
                <stop offset="100%" stopColor={isAurora ? "#7dd3fc" : "#a78bfa"} />
              </linearGradient>
              <radialGradient id="moon-sphere" cx="35%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="55%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#d97706" />
              </radialGradient>
            </defs>

            {/* Z 0: 3-Speed Parallax Starfield */}
            {STAR_LAYERS.map((stars, layerIdx) => (
              <motion.g
                key={layerIdx}
                style={prefersReduced ? undefined : starTransforms[layerIdx]}
              >
                {stars.map((s, si) => (
                  <circle
                    key={si}
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    fill="#ffffff"
                    opacity={s.o}
                  />
                ))}
              </motion.g>
            ))}

            {/* Z+2: Beveled Frosted-Glass Torus Tube (outer shadow + glass channel + specular rim) */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              stroke="rgba(2, 6, 23, 0.45)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              stroke="rgba(255, 255, 255, 0.25)"
              strokeWidth="1"
              strokeLinecap="round"
              transform="translate(0,-3.5)"
            />

            {/* Layered Deep / REM / Core Ribbons */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              stroke="url(#torus-rim)"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300 ease-out"
            />
            {ratio > 0.05 && (
              <>
                <path
                  d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                  stroke="#6366f1"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={`${deepLen} ${arcLength}`}
                  transform="translate(0, 2.2)"
                  opacity={0.75}
                />
                <path
                  d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                  stroke="#e879f9"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={`${remLen} ${arcLength}`}
                  strokeDashoffset={-deepLen}
                  transform="translate(0, -1.8)"
                  opacity={0.8}
                />
              </>
            )}

            {/* Z+3: Detent Ripple & Luminous 3D Moon Orb */}
            <motion.circle
              key={`ripple-${rippleKey}`}
              cx={orbX}
              cy={orbY}
              initial={{ r: 8, opacity: prefersReduced ? 0 : 0.7 }}
              animate={{ r: 22, opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              fill="none"
              stroke={isDebt ? "#fbbf24" : "#c4b5fd"}
              strokeWidth="1.5"
            />
            <motion.circle
              animate={{ cx: orbX, cy: orbY, scale: dragging ? 1.2 : 1 }}
              transition={ORBIT_SPRING}
              r="11"
              fill={isDebt ? "rgba(251, 191, 36, 0.34)" : "rgba(196, 181, 253, 0.35)"}
            />
            <motion.circle
              animate={{ cx: orbX, cy: orbY, scale: dragging ? 1.15 : 1 }}
              transition={ORBIT_SPRING}
              r="6.5"
              fill="url(#moon-sphere)"
              filter="url(#moon-glow)"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="0.9"
            />
          </svg>

          {/* Z+1: Mechanical Odometer Readout overlaid centered inside dome */}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="-mt-11 mb-2 flex flex-col items-center rounded-xl px-2 py-0.5 hover:bg-white/5"
            aria-label={`Open 3D Sleep Sanctuary (${displayHours})`}
          >
            <OdometerNumber
              value={displayHours}
              className="font-heading text-[26px] font-semibold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
            />
          </button>
        </div>

        {/* Footer Goal Bar */}
        <div
          className="relative z-10"
          style={prefersReduced ? undefined : { transform: "translateZ(10px)" }}
        >
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-white/75">
            <span>Goal: 8h</span>
            <span className="tabular-nums font-medium">
              {targetRatio}% Restored
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full rounded-full"
              animate={{ width: `${targetRatio}%` }}
              transition={SPATIAL_SPRING}
              style={{
                background: isDebt
                  ? "linear-gradient(90deg, #f59e0b, #fde047)"
                  : "linear-gradient(90deg, #a78bfa, #fef08a)",
              }}
            />
          </div>
        </div>
      </motion.div>

      <SleepSanctuaryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        sleepHours={clamped}
        onChangeHours={snapAndUpdate}
        historyDays={effectiveHistory}
        onOpenBreathe={onOpenBreathe}
      />
    </>
  );
}
