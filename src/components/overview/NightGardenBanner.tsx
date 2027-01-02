"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ChevronRight, Pause, Play, RotateCcw, SunMoon, Volume2, VolumeX } from "lucide-react";
import { LanguageCode } from "@/config/app";
import { playChime } from "@/lib/audio";
import { formatBannerDate } from "@/lib/date";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { useCircadian } from "@/store/CircadianContext";
import { getFlowerColor } from "@/components/habits/HabitFlowerIcon";
import { Book, Habit } from "@/types/planner";

type SkyPhase = "sunrise" | "day" | "sunset" | "night";
type SkyMode = "auto" | SkyPhase;

interface SkyTheme {
  label: string;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  lakeTop: string;
  lakeBot: string;
  mtnFar: string;
  mtnNear: string;
  celestialX: number;
  celestialY: number;
  celestialR: number;
  celestialFill: string;
  celestialGlow: string;
  reflectionFill: string;
  showStars: boolean;
  cabinLitDefault: boolean;
  meadowFill: string;
  scrimClass: string;
}

const SKY_THEMES: Record<SkyPhase, SkyTheme> = {
  sunrise: {
    label: "Sunrise",
    skyTop: "#1f254f",
    skyMid: "#7b4368",
    skyLow: "#e88a68",
    lakeTop: "#4e3c68",
    lakeBot: "#1c2347",
    mtnFar: "#382c59",
    mtnNear: "#252046",
    celestialX: 705,
    celestialY: 112,
    celestialR: 19,
    celestialFill: "#fdba74",
    celestialGlow: "rgba(251, 146, 60, 0.72)",
    reflectionFill: "rgba(251, 146, 60, 0.28)",
    showStars: false,
    cabinLitDefault: true,
    meadowFill: "#16203d",
    scrimClass: "from-[#0f1830]/75 via-[#0f1830]/35 to-transparent",
  },
  day: {
    label: "Day",
    skyTop: "#183e73",
    skyMid: "#2968a8",
    skyLow: "#60a5d8",
    lakeTop: "#1e5185",
    lakeBot: "#122c54",
    mtnFar: "#254b7a",
    mtnNear: "#1b3962",
    celestialX: 690,
    celestialY: 46,
    celestialR: 17,
    celestialFill: "#fef08a",
    celestialGlow: "rgba(253, 224, 71, 0.6)",
    reflectionFill: "rgba(254, 249, 195, 0.22)",
    showStars: false,
    cabinLitDefault: false,
    meadowFill: "#132946",
    scrimClass: "from-[#0c1d38]/72 via-[#0c1d38]/30 to-transparent",
  },
  sunset: {
    label: "Sunset",
    skyTop: "#1c1f4a",
    skyMid: "#623564",
    skyLow: "#d96b52",
    lakeTop: "#492b57",
    lakeBot: "#18193c",
    mtnFar: "#33224e",
    mtnNear: "#21193c",
    celestialX: 735,
    celestialY: 118,
    celestialR: 20,
    celestialFill: "#fb923c",
    celestialGlow: "rgba(249, 115, 22, 0.78)",
    reflectionFill: "rgba(251, 146, 60, 0.34)",
    showStars: true,
    cabinLitDefault: true,
    meadowFill: "#141834",
    scrimClass: "from-[#0f1830]/75 via-[#0f1830]/35 to-transparent",
  },
  night: {
    label: "Night",
    skyTop: "#1b2652",
    skyMid: "#26406d",
    skyLow: "#132245",
    lakeTop: "#1d355e",
    lakeBot: "#0f1d3b",
    mtnFar: "#1b2b52",
    mtnNear: "#152244",
    celestialX: 725,
    celestialY: 54,
    celestialR: 17,
    celestialFill: "#fef08a",
    celestialGlow: "rgba(254, 240, 138, 0.7)",
    reflectionFill: "rgba(254, 240, 138, 0.16)",
    showStars: true,
    cabinLitDefault: true,
    meadowFill: "#111d38",
    scrimClass: "from-[#0f1830]/70 via-[#0f1830]/30 to-transparent",
  },
};

const SKY_CYCLE: SkyMode[] = ["auto", "sunrise", "day", "sunset", "night"];

function getPhaseForHour(hour: number): SkyPhase {
  if (hour >= 5 && hour < 8) return "sunrise";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

function getGreetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

interface NightGardenBannerProps {
  selectedDate: string;
  userName: string;
  upNextLabel: string;
  habits: Habit[];
  books?: Book[];
  completedHabitIds: string[];
  isDemoMode: boolean;
  onToggleDemo: () => void;
  onPlanWeek: () => void;
  onToggleHabit?: (habitId: string) => void;
  onChangeLinkedTarget?: (value: string) => void;
  onFocusComplete?: (linkedTarget: string) => void;
  externalFocusTrigger?: number;
  externalFocusMinutes?: number;
  language?: LanguageCode;
  showFocusTimer?: boolean;
  showHabitGarden?: boolean;
}

const FOCUS_PRESETS = [15, 25, 45, 60] as const;
const DEFAULT_FOCUS_SECONDS = 25 * 60;

export function NightGardenBanner({
  selectedDate,
  userName,
  upNextLabel,
  habits,
  books = [],
  completedHabitIds,
  isDemoMode,
  onToggleDemo,
  onPlanWeek,
  onToggleHabit,
  onChangeLinkedTarget,
  onFocusComplete,
  externalFocusTrigger = 0,
  externalFocusMinutes,
  language = "en",
  showFocusTimer = true,
  showHabitGarden = true,
}: NightGardenBannerProps) {
  const prefersReduced = useReducedMotion();
  const { setPhaseOverride, setFocusDimActive } = useCircadian();
  const bannerRef = useRef<HTMLElement>(null);
  const pxRaw = useMotionValue(0);
  const pyRaw = useMotionValue(0);
  const px = useSpring(pxRaw, SPATIAL_SPRING);
  const py = useSpring(pyRaw, SPATIAL_SPRING);
  const skyShiftX = useTransform(px, (v) => v * 4);
  const mtnFarX = useTransform(px, (v) => v * -10);
  const mtnFarY = useTransform(py, (v) => v * -4);
  const mtnNearX = useTransform(px, (v) => v * -18);
  const mtnNearY = useTransform(py, (v) => v * -6);
  const fgX = useTransform(px, (v) => v * -24);

  const gardenSlots = habits.slice(0, 6);
  const [greeting, setGreeting] = useState("Good evening");
  const [autoPhase, setAutoPhase] = useState<SkyPhase>("night");
  const [skyMode, setSkyMode] = useState<SkyMode>("auto");

  // Subtle interactive scene props
  const [boatOffset, setBoatOffset] = useState(0);
  const [cabinLampOverride, setCabinLampOverride] = useState<boolean | null>(null);

  // Interactive Focus / Pomodoro timer with presets, link target, & Web Audio chime
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [focusSeconds, setFocusSeconds] = useState(DEFAULT_FOCUS_SECONDS);
  const [focusRunning, setFocusRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [linkedTarget, setLinkedTarget] = useState<string>("");
  const completedTickRef = useRef(false);

  useEffect(() => {
    const syncClock = () => {
      const hour = new Date().getHours();
      setGreeting(getGreetingForHour(hour));
      setAutoPhase(getPhaseForHour(hour));
    };
    syncClock();
    const id = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (externalFocusTrigger > 0) {
      if (externalFocusMinutes && externalFocusMinutes > 0) {
        setPresetMinutes(externalFocusMinutes);
        setFocusSeconds(externalFocusMinutes * 60);
      }
      setFocusRunning(true);
    }
  }, [externalFocusMinutes, externalFocusTrigger]);

  useEffect(() => {
    if (!focusRunning) return;
    completedTickRef.current = false;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          if (soundEnabled) playChime();
          completedTickRef.current = true;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, soundEnabled]);

  useEffect(() => {
    if (focusSeconds === 0 && !focusRunning && completedTickRef.current) {
      completedTickRef.current = false;
      if (linkedTarget && onFocusComplete) {
        onFocusComplete(linkedTarget);
      }
    }
  }, [focusSeconds, focusRunning, linkedTarget, onFocusComplete]);

  useEffect(() => {
    setPhaseOverride(skyMode === "auto" ? null : skyMode);
    return () => setPhaseOverride(null);
  }, [setPhaseOverride, skyMode]);

  useEffect(() => {
    setFocusDimActive(focusRunning);
    return () => setFocusDimActive(false);
  }, [focusRunning, setFocusDimActive]);

  const activePhase: SkyPhase = skyMode === "auto" ? autoPhase : skyMode;
  const sky = SKY_THEMES[activePhase];
  const cabinLit = cabinLampOverride ?? sky.cabinLitDefault;

  const cycleSkyMode = () => {
    const nextIdx = (SKY_CYCLE.indexOf(skyMode) + 1) % SKY_CYCLE.length;
    setSkyMode(SKY_CYCLE[nextIdx]);
    setCabinLampOverride(null);
  };

  const mins = String(Math.floor(focusSeconds / 60)).padStart(2, "0");
  const secs = String(focusSeconds % 60).padStart(2, "0");
  const bloomedCount = gardenSlots.filter((h) =>
    completedHabitIds.includes(h.id)
  ).length;

  return (
    <section
      ref={bannerRef}
      onPointerMove={(e) => {
        if (prefersReduced || !bannerRef.current) return;
        const rect = bannerRef.current.getBoundingClientRect();
        pxRaw.set((e.clientX - rect.left) / rect.width - 0.5);
        pyRaw.set((e.clientY - rect.top) / rect.height - 0.5);
      }}
      onPointerLeave={() => {
        pxRaw.set(0);
        pyRaw.set(0);
      }}
      className="obsidian-glass relative overflow-hidden rounded-2xl bg-[#101c3a] p-5 md:p-6"
      aria-label="Daily overview greeting and time-aware habit garden"
    >
      {/* Time-Aware Multi-Plane 3D Parallax SVG Scene */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700"
        viewBox="0 0 960 220"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dynamic-sky" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor={sky.skyTop} />
            <stop offset="55%" stopColor={sky.skyMid} />
            <stop offset="100%" stopColor={sky.skyLow} />
          </linearGradient>
          <linearGradient id="dynamic-lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky.lakeTop} />
            <stop offset="100%" stopColor={sky.lakeBot} />
          </linearGradient>
          <radialGradient id="celestial-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={sky.celestialGlow} />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        <rect width="960" height="220" fill="url(#dynamic-sky)" />

        {sky.showStars && (
          <g opacity={activePhase === "sunset" ? 0.45 : 0.9}>
            <circle cx="95" cy="34" r="1.4" fill="rgba(255,255,255,0.7)" />
            <circle cx="190" cy="22" r="1.1" fill="rgba(255,255,255,0.55)" />
            <circle cx="320" cy="40" r="1.5" fill="rgba(255,255,255,0.75)" />
            <circle cx="445" cy="26" r="1.2" fill="rgba(255,255,255,0.55)" />
            <circle cx="560" cy="46" r="1.1" fill="rgba(255,255,255,0.5)" />
            <circle cx="645" cy="24" r="1.5" fill="rgba(255,255,255,0.8)" />
            <circle cx="835" cy="36" r="1.3" fill="rgba(255,255,255,0.65)" />
            {activePhase === "night" && (
              <line
                x1="590"
                y1="38"
                x2="650"
                y2="16"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            )}
          </g>
        )}

        {/* Sun / Moon + Glow (far parallax plane) */}
        <motion.g style={prefersReduced ? undefined : { x: skyShiftX }}>
          <circle
            cx={sky.celestialX}
            cy={sky.celestialY}
            r={sky.celestialR * 2.7}
            fill="url(#celestial-glow)"
          />
          <circle
            cx={sky.celestialX}
            cy={sky.celestialY}
            r={sky.celestialR}
            fill={sky.celestialFill}
          />
        </motion.g>

        {/* Mountains (mid parallax planes) */}
        <motion.path
          style={prefersReduced ? undefined : { x: mtnFarX, y: mtnFarY }}
          d="M-30 145 L140 96 L270 138 L420 88 L560 128 L690 82 L840 126 L990 95 L990 155 L-30 155 Z"
          fill={sky.mtnFar}
          opacity="0.88"
        />
        <motion.path
          style={prefersReduced ? undefined : { x: mtnNearX, y: mtnNearY }}
          d="M-30 150 L185 112 L330 146 L490 104 L650 142 L810 108 L990 140 L990 160 L-30 160 Z"
          fill={sky.mtnNear}
        />

        {/* Drifting lakeside mist */}
        {!prefersReduced && (
          <ellipse
            cx="480"
            cy="144"
            rx="310"
            ry="14"
            fill="rgba(255,255,255,0.12)"
            className="spatial-mist"
          />
        )}

        {/* Reflective lake */}
        <rect x="0" y="146" width="960" height="44" fill="url(#dynamic-lake)" />
        <ellipse
          cx={sky.celestialX}
          cy="163"
          rx="42"
          ry="5.5"
          fill={sky.reflectionFill}
        />

        {/* Foreground shoreline props (near parallax plane) */}
        <motion.g style={prefersReduced ? undefined : { x: fgX }}>

        {/* Sailboat (interactive offset) */}
        <g
          transform={`translate(${618 + boatOffset}, 137)`}
          style={{ transition: "transform 600ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        >
          <path d="M0 14 H20 L16 18 H4 Z" fill="#cbd5e1" />
          <path d="M9 0 L9 13 L18 13 Z" fill="#f8fafc" />
          <path d="M8 2 L2 13 L8 13 Z" fill="#e2e8f0" opacity="0.85" />
        </g>

        {/* Cozy cabin */}
        <g transform="translate(768, 118)">
          <rect x="12" y="18" width="46" height="24" rx="2" fill="#2c243a" />
          <polygon points="6,20 35,3 64,20" fill="#1e1b2e" />
          <rect
            x="20"
            y="25"
            width="9"
            height="9"
            rx="1"
            fill={cabinLit ? "#fbbf24" : "#64748b"}
          />
          <rect
            x="39"
            y="25"
            width="9"
            height="9"
            rx="1"
            fill={cabinLit ? "#fbbf24" : "#64748b"}
          />
          <rect x="31" y="29" width="6" height="13" fill="#78350f" />
        </g>

        {/* Pine trees */}
        <g fill="#0c1733">
          <polygon points="848,162 864,100 880,162" />
          <polygon points="875,165 896,86 917,165" />
          <polygon points="910,168 932,96 954,168" />
          <polygon points="738,158 750,118 762,158" />
        </g>
        </motion.g>

        <rect x="0" y="182" width="960" height="38" fill={sky.meadowFill} />
      </svg>

      {/* Subtle interactive hotspots over the Sailboat & Cabin */}
      <button
        type="button"
        onClick={() => setBoatOffset((prev) => (prev === 0 ? -48 : prev === -48 ? 36 : 0))}
        aria-label="Glide sailboat across the lake"
        title="Tap to glide sailboat"
        style={{ transform: `translateX(${boatOffset * 0.75}px)` }}
        className="pointer-events-auto absolute right-[32%] bottom-[25%] z-20 hidden h-10 w-12 cursor-pointer rounded-full bg-transparent transition-all hover:bg-white/5 sm:block"
      />
      <button
        type="button"
        onClick={() => setCabinLampOverride((prev) => !(prev ?? sky.cabinLitDefault))}
        aria-pressed={cabinLit}
        aria-label="Toggle cabin lantern lights"
        title="Tap to toggle cabin lights"
        className="pointer-events-auto absolute right-[13.5%] bottom-[24%] z-20 hidden h-12 w-16 cursor-pointer rounded-lg bg-transparent transition-colors hover:bg-white/5 sm:block"
      />

      {/* Readability scrim */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${sky.scrimClass}`}
        aria-hidden="true"
      />

      {/* Foreground Content */}
      <div className="pointer-events-none relative z-10 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="pointer-events-auto">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-sky-100/90" data-lang={language}>
              {formatBannerDate(selectedDate)}
            </p>
            <h2 className="font-heading mt-1 text-3xl text-white md:text-4xl">
              {greeting}, {userName}
            </h2>
            <p className="mt-1 text-xs text-slate-100/90">
              Up next:{" "}
              <button
                type="button"
                onClick={onPlanWeek}
                className="font-medium text-white underline-offset-2 hover:underline"
              >
                {upNextLabel}
              </button>
            </p>
          </div>

          {/* Interactive Controls: Sky Time Pill + Focus Timer + Play Demo + Plan Week */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={cycleSkyMode}
              title="Cycle sky time: Auto, Sunrise, Day, Sunset, Night"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/55 px-2.5 py-2 text-[11.5px] font-medium text-white backdrop-blur-md hover:bg-slate-950/80"
            >
              <SunMoon className="h-3.5 w-3.5 text-amber-200" />
              <span>
                {sky.label}
                {skyMode === "auto" ? " · Auto" : ""}
              </span>
            </button>

            {showFocusTimer && (
              <div
                className={`relative inline-flex flex-wrap items-center gap-1.5 rounded-xl border px-2.5 py-1.5 backdrop-blur-md transition-all duration-500 ${
                  focusRunning
                    ? "border-amber-300/50 bg-slate-950/75 shadow-[0_0_28px_rgba(217,142,74,0.42),inset_0_1px_0_rgba(255,255,255,0.24)]"
                    : "border-white/15 bg-slate-950/65"
                }`}
              >
                {focusRunning && !prefersReduced && (
                  <span
                    aria-hidden="true"
                    className="focus-halo-pulse pointer-events-none absolute -inset-1 -z-10 rounded-2xl bg-amber-400/20 blur-md"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setFocusRunning((r) => !r)}
                  aria-label={focusRunning ? "Pause focus timer" : "Start focus timer"}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  {focusRunning ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 ml-0.5 fill-current" />
                  )}
                </button>
                <div className="pr-1">
                  <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-[var(--accent-soft)] leading-none">
                    Focus
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-white">
                    {mins}:{secs}
                  </span>
                </div>
                <div className="hidden items-center gap-0.5 sm:flex" role="group" aria-label="Focus presets">
                  {FOCUS_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setFocusRunning(false);
                        setPresetMinutes(p);
                        setFocusSeconds(p * 60);
                      }}
                      aria-pressed={presetMinutes === p}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                        presetMinutes === p
                          ? "bg-white/20 text-white"
                          : "text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {(habits.length > 0 || books.length > 0) && (
                  <select
                    value={linkedTarget}
                    onChange={(e) => {
                      setLinkedTarget(e.target.value);
                      onChangeLinkedTarget?.(e.target.value);
                    }}
                    aria-label="Link focus timer to Habit or Book"
                    className="max-w-[130px] rounded-md border border-white/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-200 focus:outline-none"
                  >
                    <option value="">Link: None</option>
                    {habits.map((h) => (
                      <option key={h.id} value={`habit:${h.id}`}>
                        Habit: {h.title}
                      </option>
                    ))}
                    {books.map((b) => (
                      <option key={b.id} value={`book:${b.id}`}>
                        Book: {b.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) playChime();
                  }}
                  aria-label={soundEnabled ? "Mute focus chime" : "Enable focus chime"}
                  title={soundEnabled ? "Chime enabled (click to test/mute)" : "Chime muted"}
                  className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3 w-3" />
                  ) : (
                    <VolumeX className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocusRunning(false);
                    setFocusSeconds(presetMinutes * 60);
                  }}
                  aria-label="Reset focus timer"
                  className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            )}

            {!isDemoMode && (
              <button
                type="button"
                onClick={onToggleDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/55 px-3 py-2 text-xs font-medium text-white backdrop-blur-xs hover:bg-slate-900/80"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Play demo</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPlanWeek}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-slate-900/55 px-3 py-2 text-xs font-medium text-white backdrop-blur-xs hover:bg-slate-900/80"
            >
              <span>Plan my week</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 6-slot interactive flower garden + bloom counter */}
        {showHabitGarden && (
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4 pt-2">
            <div
              className="pointer-events-auto flex items-end gap-4 sm:gap-8"
              aria-label="Interactive daily habit garden"
            >
              {gardenSlots.map((habit) => {
                const bloomed = completedHabitIds.includes(habit.id);
                const petalColor = getFlowerColor(habit.colorToken);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit?.(habit.id)}
                    aria-pressed={bloomed}
                    title={`${habit.title} (${bloomed ? "Bloomed — tap to undo" : "Sprout — tap to bloom"})`}
                    className="group flex flex-col items-center rounded-lg p-1 transition-transform hover:-translate-y-1 active:scale-95"
                  >
                    <svg
                      width="26"
                      height="28"
                      viewBox="0 0 26 28"
                      fill="none"
                      className={`transition-transform duration-300 ${
                        bloomed ? "scale-105" : "scale-95 opacity-85 group-hover:opacity-100"
                      }`}
                    >
                      <path
                        d="M13 26 V13"
                        stroke="#4ade80"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M13 21 C10 21 8 19 8 16.5 C10.8 16.5 13 18.5 13 21 Z"
                        fill="#4ade80"
                      />
                      <path
                        d="M13 19 C16 19 18 17 18 14.5 C15.2 14.5 13 16.5 13 19 Z"
                        fill="#22c55e"
                      />
                      {bloomed && (
                        <g>
                          <circle cx="13" cy="5.5" r="2.8" fill={petalColor} />
                          <circle cx="17.5" cy="8.5" r="2.8" fill={petalColor} />
                          <circle cx="15.8" cy="13.2" r="2.8" fill={petalColor} />
                          <circle cx="10.2" cy="13.2" r="2.8" fill={petalColor} />
                          <circle cx="8.5" cy="8.5" r="2.8" fill={petalColor} />
                          <circle cx="13" cy="9.7" r="2.4" fill="#fde047" />
                        </g>
                      )}
                    </svg>
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-3 py-1 text-[11px] text-slate-200 backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-[var(--status-success)]" />
              <span>
                Habit garden:{" "}
                <strong className="tabular-nums text-white">{bloomedCount}</strong>{" "}
                of {gardenSlots.length} blooming
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
