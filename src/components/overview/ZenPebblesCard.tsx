"use client";

import { useState } from "react";
import { CategoryColorMap, LanguageCode, NavRouteId } from "@/config/app";
import { getDictionary } from "@/lib/i18n";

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
 * Interactive stacked balancing zen pebbles SVG (PDF Section 2 Visual Anchor Metric).
 * Each pebble fills and illuminates smoothly based on the aggregate daily balance (0-100%).
 */
export function ZenPebblesCard({
  dimensions,
  language = "en",
  onNavigate,
}: ZenPebblesCardProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const dict = getDictionary(language);

  const totalDone = dimensions.reduce((sum, d) => sum + d.done, 0);
  const totalCount = dimensions.reduce((sum, d) => sum + d.total, 0);
  const overallPercent =
    totalCount > 0 ? Math.round((totalDone / totalCount) * 100) : 0;

  // 5 stacked pebbles bottom-to-top: filled threshold 10%, 30%, 50%, 70%, 90%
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

  const activeDim =
    hoveredIdx !== null ? dimensions[hoveredIdx] : undefined;

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        {/* Left: Zen Pebble SVG Stack */}
        <div className="flex flex-col items-center justify-center sm:col-span-5">
          <div className="relative flex items-center justify-center">
            <svg
              width="168"
              height="120"
              viewBox="0 0 160 116"
              fill="none"
              role="img"
              aria-label={`Daily balance ${overallPercent}% stacked zen pebbles`}
            >
              {/* Soft shadow ground */}
              <ellipse
                cx="80"
                cy="108"
                rx="60"
                ry="5"
                fill="currentColor"
                opacity="0.1"
              />
              {pebbles.map((p) => {
                const active = overallPercent >= p.threshold;
                const isHovered = hoveredIdx === p.idx;
                return (
                  <g
                    key={p.idx}
                    onMouseEnter={() => setHoveredIdx(p.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => {
                      const dim = dimensions[p.idx];
                      if (dim && onNavigate) onNavigate(dim.route);
                    }}
                    className="cursor-pointer transition-transform duration-300"
                    style={{
                      transform: isHovered ? "translateY(-2px)" : "translateY(0px)",
                    }}
                  >
                    <ellipse
                      cx={p.cx}
                      cy={p.cy}
                      rx={p.rx}
                      ry={p.ry}
                      fill={active ? p.color : "rgba(148, 163, 184, 0.18)"}
                      opacity={active ? (isHovered ? 1 : 0.92) : 0.45}
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth={isHovered ? "1.6" : "0.8"}
                    />
                    <ellipse
                      cx={p.cx - p.rx * 0.22}
                      cy={p.cy - p.ry * 0.28}
                      rx={p.rx * 0.42}
                      ry={p.ry * 0.28}
                      fill="#ffffff"
                      opacity={active ? 0.22 : 0.08}
                    />
                  </g>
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
              <p className="font-heading tabular-nums text-4xl text-[var(--text-primary)]">
                {overallPercent}%
              </p>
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
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: dim.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
