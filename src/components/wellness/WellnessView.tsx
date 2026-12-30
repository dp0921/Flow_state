"use client";

import { useActivePlanner } from "@/store/PlannerContext";
import { MoodLevel } from "@/types/planner";
import { BreatheCard } from "@/components/wellness/BreatheCard";
import { SleepWidget } from "@/components/wellness/SleepWidget";
import { WaterWidget } from "@/components/wellness/WaterWidget";

const MOOD_OPTIONS: { value: MoodLevel; emoji: string; label: string }[] = [
  { value: 1, emoji: "😢", label: "Low" },
  { value: 2, emoji: "😴", label: "Tired" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
];

export function WellnessView() {
  const planner = useActivePlanner();
  const day = planner.wellnessDays.find((w) => w.date === planner.selectedDate) ?? {
    date: planner.selectedDate,
    waterGlasses: 0,
    sleepHours: 7.5,
    mood: 4 as MoodLevel,
    energyPercent: 75,
  };

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <WaterWidget
          glasses={day.waterGlasses}
          goal={planner.settings.dailyWaterGoal}
          unit={planner.settings.waterUnit}
          onChangeGlasses={(next) =>
            planner.setWaterGlasses(planner.selectedDate, next)
          }
        />

        <SleepWidget
          sleepHours={day.sleepHours}
          onChangeHours={(next) =>
            planner.setSleepHours(planner.selectedDate, next)
          }
        />

        <BreatheCard />

        <section className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
          <div>
            <h3 className="font-heading text-xl text-[var(--text-primary)]">
              How do you feel?
            </h3>
            <div
              className="mt-4 grid grid-cols-5 gap-2"
              role="group"
              aria-label="Mood selector"
            >
              {MOOD_OPTIONS.map((opt) => {
                const selected = day.mood === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => planner.setMood(planner.selectedDate, opt.value)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-3 transition-colors ${
                      selected
                        ? "border-[var(--accent-soft)] bg-white/10 text-[var(--text-primary)]"
                        : "border-transparent bg-white/[0.02] text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-secondary)]"
                    }`}
                  >
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {opt.emoji}
                    </span>
                    <span className="text-[11px] font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs">
              <label
                htmlFor="energy-slider"
                className="font-medium text-[var(--text-secondary)]"
              >
                Energy ·{" "}
                <span className="tabular-nums text-[var(--text-primary)]">
                  {day.energyPercent}%
                </span>
              </label>
            </div>
            <input
              id="energy-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={day.energyPercent}
              onChange={(e) =>
                planner.setEnergyPercent(
                  planner.selectedDate,
                  Number(e.target.value)
                )
              }
              className="h-2 w-full cursor-pointer accent-[var(--accent-soft)]"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
