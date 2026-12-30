"use client";

import { Minus, Plus } from "lucide-react";

interface SleepWidgetProps {
  sleepHours: number;
  onChangeHours: (next: number) => void;
}

export function SleepWidget({ sleepHours, onChangeHours }: SleepWidgetProps) {
  const targetHours = 8;
  const ratio = Math.min(1, Math.max(0, sleepHours / 10));
  // Semicircle from left (20,76) to right (140,76), center (80,76), radius 60
  const r = 56;
  const cx = 80;
  const cy = 76;
  const angleRad = Math.PI * (1 - ratio); // pi (left) -> 0 (right)
  const orbX = cx + r * Math.cos(angleRad);
  const orbY = cy - r * Math.sin(angleRad);
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - ratio);
  const targetRatio = Math.min(100, Math.round((sleepHours / targetHours) * 100));

  return (
    <div
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-4 md:p-5"
      style={{ backgroundColor: "var(--card-sleep)" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-heading text-xl text-white">Sleep</h3>
          <p className="mt-0.5 text-xs text-white/75">Last night</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeHours(sleepHours - 0.5)}
            aria-label="Decrease sleep hours"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/85 hover:bg-white/20"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onChangeHours(sleepHours + 0.5)}
            aria-label="Increase sleep hours"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/85 hover:bg-white/20"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="my-2 flex flex-col items-center justify-center">
        <svg
          width="160"
          height="92"
          viewBox="0 0 160 92"
          fill="none"
          aria-label={`Sleep duration ${sleepHours} hours`}
        >
          {/* Decorative stars */}
          <circle cx="24" cy="24" r="1" fill="rgba(255,255,255,0.55)" />
          <circle cx="42" cy="14" r="1.2" fill="rgba(255,255,255,0.45)" />
          <circle cx="122" cy="18" r="1.1" fill="rgba(255,255,255,0.6)" />
          <circle cx="138" cy="34" r="0.9" fill="rgba(255,255,255,0.4)" />

          {/* Background arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Progress arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            stroke="#c4b5fd"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />

          {/* Glowing moon orb */}
          <circle cx={orbX} cy={orbY} r="9" fill="rgba(253, 224, 71, 0.25)" />
          <circle cx={orbX} cy={orbY} r="5.5" fill="#fef08a" />

          <text
            x={cx}
            y="72"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="22"
            fontWeight="600"
            className="tabular-nums"
          >
            {sleepHours.toFixed(1)} h
          </text>
        </svg>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-white/75">
          <span>Goal: 8h</span>
          <span className="tabular-nums">{targetRatio}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-amber-200 transition-all duration-300"
            style={{ width: `${targetRatio}%` }}
          />
        </div>
      </div>
    </div>
  );
}
