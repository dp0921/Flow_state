"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CategoryColorMap, LanguageCode, NavRouteId } from "@/config/app";
import { getDictionary } from "@/lib/i18n";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { GlassCard, OdometerNumber } from "@/components/ui/SpatialPrimitives";

interface BalanceDimension {
  key: string;
  label: string;
  done: number;
  total: number;
  color: string;
  route: NavRouteId;
}

interface ZenPebblesCardProps {
  dimensions: BalanceDimension[];
  categoryColors: CategoryColorMap;
  language?: LanguageCode;
  onNavigate?: (route: NavRouteId) => void;
}

/**
 * 3D sculpted stone pebble cairn with weighted spring bounce, specular
 * multi-stop lighting, and interactive hover drill-down.
 */
export function ZenPebblesCard({
  dimensions,
  language = "en",
  onNavigate,
}: ZenPebblesCardProps) {
  const prefersReduced = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const dict = getDictionary(language);

  const totalDone = dimensions.reduce((sum, d) => sum + d.done, 0);
  const totalCount = dimensions.reduce((sum, d) => sum + d.total, 0);
  const overallPercent =
    totalCount > 0 ? Math.round((totalDone / totalCount) * 100) : 0;

  const pebbles = [
    {
      idx: 0,
      cx: 80,
      cy: 95,
      rx: 56,
      ry: 15,
      threshold: 10,
      color: dimensions[0]?.color ?? "#8DA585",
      label: dimensions[0]?.label ?? "Habits",
    },
    {
      idx: 1,
      cx: 80,
      cy: 75,
      rx: 44,
      ry: 13,
      threshold: 30,
      color: dimensions[1]?.color ?? "#D98E4A",
      label: dimensions[1]?.label ?? "Tasks",
    },
    {
      idx: 2,
      cx: 79,
      cy: 57,
      rx: 34,
      ry: 11,
      threshold: 50,
      color: dimensions[2]?.color ?? "#D9A0A6",
      label: dimensions[2]?.label ?? "Schedule",
    },
    {
      idx: 3,
      cx: 81,
      cy: 41,
      rx: 25,
      ry: 9,
      threshold: 70,
      color: dimensions[3]?.color ?? "#E58872",
      label: dimensions[3]?.label ?? "Routines",
    },
    {
      idx: 4,
      cx: 80,
      cy: 27,
      rx: 16,
      ry: 7,
      threshold: 90,
      color: dimensions[4]?.color ?? "#F0B893",
      label: dimensions[4]?.label ?? "Hydration",
    },
  ];

  const activeDim = hoveredIdx !== null ? dimensions[hoveredIdx] : undefined;

  return (
    <GlassCard
      glowRgb="217, 142, 74"
      className="h-full p-4 md:p-5"
    >
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        {/* Left: 3D Sculpted Pebble Cairn */}
        <div className="flex flex-col items-center justify-center sm:col-span-5">
          <div className="relative flex items-center justify-center">
            <svg
              width="174"
              height="126"
              viewBox="0 0 160 118"
              fill="none"
              role="img"
              aria-label={`Daily balance ${overallPercent}% stacked zen pebbles`}
            >
              <defs>
                {pebbles.map((p) => (
                  <radialGradient
                    key={`grad-${p.idx}`}
                    id={`pebble-3d-${p.idx}`}
                    cx="32%"
                    cy="28%"
                    r="72%"
                  >
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
                    <stop offset="32%" stopColor={p.color} stopOpacity="0.98" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.58" />
                  </radialGradient>
                ))}
                <radialGradient id="pebble-ground-shadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft occlusion shadow on surface */}
              <ellipse
                cx="80"
                cy="109"
                rx="62"
                ry="6"
                fill="url(#pebble-ground-shadow)"
              />

              {pebbles.map((p) => {
                const active = overallPercent >= p.threshold;
                const isHovered = hoveredIdx === p.idx;
                return (
                  <motion.g
                    key={p.idx}
                    initial={
                      prefersReduced
                        ? false
                        : { y: -26 - p.idx * 8, opacity: 0 }
                    }
                    animate={{
                      y: isHovered ? -4 : 0,
                      scale: isHovered ? 1.04 : 1,
                      opacity: 1,
                    }}
                    transition={{
                      ...SPATIAL_SPRING,
                      delay: prefersReduced ? 0 : p.idx * 0.06,
                    }}
                    onMouseEnter={() => setHoveredIdx(p.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => {
                      const dim = dimensions[p.idx];
                      if (dim && onNavigate) onNavigate(dim.route);
                    }}
                    className="cursor-pointer"
                    style={{ transformOrigin: `${p.cx}px ${p.cy}px` }}
                  >
                    {/* Base underside stone bevel */}
                    <ellipse
                      cx={p.cx}
                      cy={p.cy + 2.2}
                      rx={p.rx * 0.96}
                      ry={p.ry * 0.94}
                      fill={active ? "rgba(0,0,0,0.42)" : "rgba(0,0,0,0.18)"}
                    />
                    {/* Main sculpted stone body */}
                    <ellipse
                      cx={p.cx}
                      cy={p.cy}
                      rx={p.rx}
                      ry={p.ry}
                      fill={
                        active
                          ? `url(#pebble-3d-${p.idx})`
                          : "rgba(148, 163, 184, 0.2)"
                      }
                      opacity={active ? 1 : 0.48}
                      stroke={
                        isHovered
                          ? "rgba(255,255,255,0.48)"
                          : "rgba(255,255,255,0.18)"
                      }
                      strokeWidth={isHovered ? "1.3" : "0.7"}
                    />
                    {/* Soft top rim light highlight */}
                    <ellipse
                      cx={p.cx - p.rx * 0.22}
                      cy={p.cy - p.ry * 0.34}
                      rx={p.rx * 0.4}
                      ry={p.ry * 0.24}
                      fill="#ffffff"
                      opacity={active ? 0.34 : 0.1}
                    />
                  </motion.g>
                );
              })}
            </svg>
          </div>
          <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
            {activeDim
              ? `${activeDim.label}: ${activeDim.done}/${activeDim.total}`
              : "Tap a pebble to jump"}
          </p>
        </div>

        {/* Right: Aggregate % + Category Breakdown Bars */}
        <div className="sm:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                {dict.dailyBalance}
              </p>
              <OdometerNumber
                value={`${overallPercent}%`}
                className="font-heading text-4xl text-[var(--text-primary)]"
              />
            </div>
            <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
              {totalDone} / {totalCount} done
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {dimensions.map((dim, idx) => {
              const pct =
                dim.total > 0 ? Math.round((dim.done / dim.total) * 100) : 0;
              return (
                <button
                  key={dim.key}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => onNavigate?.(dim.route)}
                  className="block w-full text-left transition-opacity hover:opacity-90"
                >
                  <div className="mb-0.5 flex items-center justify-between text-[11.5px]">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {dim.label}
                    </span>
                    <span className="tabular-nums text-[var(--text-muted)]">
                      {dim.done}/{dim.total}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className="h-full rounded-full"
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={SPATIAL_SPRING}
                      style={{ backgroundColor: dim.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
