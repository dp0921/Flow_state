"use client";

import { Minus, Plus } from "lucide-react";
import { WaterUnit } from "@/types/planner";

interface WaterWidgetProps {
  glasses: number;
  goal: number;
  unit: WaterUnit;
  onChangeGlasses: (next: number) => void;
  compact?: boolean;
}

export function WaterWidget({
  glasses,
  goal,
  unit,
  onChangeGlasses,
  compact = false,
}: WaterWidgetProps) {
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, Math.max(0, glasses / safeGoal));
  const totalAmount =
    unit === "oz" ? Math.round(glasses * 8.45) : glasses * 250;
  const unitLabel = unit === "oz" ? "oz" : "ml";

  // SVG glass interior runs from y=14 (top) to y=82 (bottom), height=68
  const fillHeight = Math.round(ratio * 66);
  const fillY = 82 - fillHeight;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            Water
          </h3>
          <span className="tabular-nums text-xs font-medium text-[var(--text-secondary)]">
            {totalAmount} {unitLabel}
          </span>
        </div>
        <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
          {glasses} / {safeGoal} glasses
        </p>
      </div>

      <div className={`my-3 flex items-center justify-center ${compact ? "py-1" : "py-2"}`}>
        <button
          type="button"
          onClick={() => onChangeGlasses(glasses + 1)}
          title="Tap glass to log +1 glass of water"
          aria-label={`Water intake ${glasses} of ${safeGoal} glasses — click to add a glass`}
          className="rounded-2xl p-1 transition-transform hover:scale-105 active:scale-95"
        >
          <svg
            width={compact ? 72 : 84}
            height={compact ? 88 : 98}
            viewBox="0 0 80 96"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="water-glass-clip">
                <path d="M16 12 H64 L57 84 C56.5 87 54 89 51 89 H29 C26 89 23.5 87 23 84 L16 12 Z" />
              </clipPath>
              <linearGradient id="water-liquid-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>

            {/* Dark glass body */}
            <path
              d="M16 12 H64 L57 84 C56.5 87 54 89 51 89 H29 C26 89 23.5 87 23 84 L16 12 Z"
              fill="#070d1b"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.8"
            />

            {/* Animated water level */}
            <g clipPath="url(#water-glass-clip)">
              <rect
                x="12"
                y={fillY}
                width="56"
                height={fillHeight + 10}
                fill="url(#water-liquid-grad)"
                className="transition-all duration-300 ease-out"
              />
              {fillHeight > 4 && (
                <ellipse
                  cx="40"
                  cy={fillY}
                  rx="24"
                  ry="3"
                  fill="rgba(186, 230, 253, 0.55)"
                  className="transition-all duration-300 ease-out"
                />
              )}
            </g>

            {/* Rim highlight */}
            <ellipse
              cx="40"
              cy="12"
              rx="24"
              ry="3"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.4"
            />
          </svg>
        </button>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onChangeGlasses(glasses - 1)}
          disabled={glasses <= 0}
          aria-label="Remove one glass of water"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onChangeGlasses(glasses + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add a glass</span>
        </button>
      </div>
    </div>
  );
}
