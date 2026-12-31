"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { APP_NAME, NAV_ITEMS, THEMES, ThemeId } from "@/config/app";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useActivePlanner } from "@/store/PlannerContext";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { HabitFlowerIcon } from "@/components/habits/HabitFlowerIcon";
import { NightGardenBanner } from "@/components/overview/NightGardenBanner";
import { WeekStrip } from "@/components/overview/WeekStrip";
import { WaterWidget } from "@/components/wellness/WaterWidget";

type ShowcaseTab = "overview" | "habits" | "journal" | "bookshelf";

const MODULE_TABS: { id: ShowcaseTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "habits", label: "Habits" },
  { id: "journal", label: "Journal" },
  { id: "bookshelf", label: "Bookshelf" },
];

/**
 * Overlapping Desktop macOS window + iPhone mockup built from live interactive
 * flow_state components with Stitch-redesigned module tabs & live theme switcher.
 */
export function DeviceShowcase() {
  const planner = useActivePlanner();
  const { activeYear } = useActiveYear();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("overview");
  const [previewTheme, setPreviewTheme] = useState<ThemeId>("midnight");

  const activeHabits = planner.habits.filter((h) => !h.archived);
  const todayLog = planner.habitLogs.find((l) => l.date === planner.selectedDate);
  const completedIds = todayLog?.completedHabitIds ?? [];
  const wellness = planner.wellnessDays.find(
    (w) => w.date === planner.selectedDate
  ) ?? {
    date: planner.selectedDate,
    waterGlasses: 4,
    sleepHours: 7.5,
    energyPercent: 75,
  };

  const completedCount = completedIds.filter((id) =>
    activeHabits.some((h) => h.id === id)
  ).length;
  const balancePct =
    activeHabits.length === 0
      ? 0
      : Math.round((completedCount / activeHabits.length) * 100);

  const todayJournal = planner.journalEntries.find(
    (e) => e.date === planner.selectedDate
  );

  return (
    <div
      id="device-showcase"
      data-theme={previewTheme}
      className="relative mx-auto w-full max-w-[780px] pb-6 xl:pr-52"
    >
      {/* Top Interactive Controls: Module Tabs + Live Theme Preview Pills */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#0b1326]/90 p-1"
          role="tablist"
          aria-label="Preview workspace modules"
        >
          {MODULE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--accent-primary)] font-semibold text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0b1326]/90 p-1"
          role="group"
          aria-label="Live theme preview"
        >
          {THEMES.map((t) => {
            const active = previewTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPreviewTheme(t.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] transition-colors ${
                  active
                    ? "border border-[var(--accent-soft)]/45 bg-[var(--bg-card)] font-semibold text-[var(--text-primary)]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: t.dotColor }}
                  aria-hidden="true"
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop macOS Window Frame */}
      <div className="overflow-hidden rounded-2xl border border-[var(--accent-soft)]/25 bg-[var(--bg-app)] shadow-[0_25px_70px_-15px_rgba(67,98,195,0.45)] transition-colors duration-300">
        {/* Window Chrome */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/85 px-3.5 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/85" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/85" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/85" />
          </div>
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            {APP_NAME} —{" "}
            {MODULE_TABS.find((t) => t.id === activeTab)?.label ?? "Overview"}
          </span>
          <span className="rounded-full border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--status-success)]">
            ✓ Saved
          </span>
        </div>

        {/* Real Desktop Shell Preview */}
        <div className="flex min-h-[390px]">
          {/* Compact Sidebar */}
          <div className="hidden w-[132px] shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2.5 sm:block">
            <BrandLogo size="sm" />
            <ul className="mt-3 space-y-0.5">
              {NAV_ITEMS.slice(0, 8).map((item) => {
                const isSelected =
                  item.id === activeTab ||
                  (activeTab === "overview" && item.id === "overview");
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          item.id === "overview" ||
                          item.id === "habits" ||
                          item.id === "journal" ||
                          item.id === "bookshelf"
                        ) {
                          setActiveTab(item.id);
                        }
                      }}
                      className={`w-full rounded-lg px-2 py-1 text-left text-[10.5px] font-medium transition-colors ${
                        isSelected
                          ? "bg-white/10 text-[var(--text-primary)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Dynamic Module Preview */}
          <div className="min-w-0 flex-1 space-y-2.5 p-3">
            {activeTab === "overview" && (
              <>
                <NightGardenBanner
                  selectedDate={planner.selectedDate}
                  userName={planner.settings.name}
                  upNextLabel="Plan the week"
                  habits={activeHabits}
                  completedHabitIds={completedIds}
                  isDemoMode
                  onToggleDemo={() => {}}
                  onPlanWeek={() => setActiveTab("habits")}
                  onToggleHabit={(habitId) =>
                    planner.toggleHabitForDate(habitId, planner.selectedDate)
                  }
                />

                <WeekStrip
                  selectedDate={planner.selectedDate}
                  onSelectDate={planner.setSelectedDate}
                />

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 sm:col-span-8">
                    <div className="mb-2 flex items-center justify-between text-[11px]">
                      <span className="font-heading text-base text-[var(--text-primary)]">
                        Daily habits
                      </span>
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {completedCount} / {activeHabits.length} done
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {activeHabits.slice(0, 6).map((h) => {
                        const done = completedIds.includes(h.id);
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() =>
                              planner.toggleHabitForDate(h.id, planner.selectedDate)
                            }
                            aria-pressed={done}
                            className="rounded-lg border border-white/10 p-2 text-left transition-transform active:scale-[0.97]"
                            style={{ backgroundColor: `var(${h.colorToken})` }}
                          >
                            <div className="flex items-center justify-between">
                              <HabitFlowerIcon
                                colorToken={h.colorToken}
                                size={14}
                                bloomed
                              />
                              <span
                                className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[8px] ${
                                  done
                                    ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                                    : "border-white/35"
                                }`}
                              >
                                {done ? <Check className="h-2 w-2" /> : null}
                              </span>
                            </div>
                            <p className="mt-2 text-[10.5px] font-semibold text-white">
                              {h.title}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="hidden sm:col-span-4 sm:block">
                    <WaterWidget
                      glasses={wellness.waterGlasses}
                      goal={planner.settings.dailyWaterGoal}
                      unit={planner.settings.waterUnit}
                      onChangeGlasses={(next) =>
                        planner.setWaterGlasses(planner.selectedDate, next)
                      }
                      compact
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === "habits" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-heading text-lg text-[var(--text-primary)]">
                      84-Day Consistency
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[var(--status-success)]">
                      {balancePct}% today
                    </span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    {Array.from({ length: 36 }, (_, idx) => {
                      const shades = [
                        "bg-white/10",
                        "bg-emerald-900/80",
                        "bg-emerald-700/85",
                        "bg-emerald-500/85",
                        "bg-[#10b981]",
                      ];
                      return (
                        <span
                          key={idx}
                          className={`h-3.5 rounded-[3px] ${
                            shades[(idx * 3 + completedCount) % shades.length]
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activeHabits.slice(0, 4).map((h) => {
                    const done = completedIds.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          planner.toggleHabitForDate(h.id, planner.selectedDate)
                        }
                        className="flex items-center justify-between rounded-xl border border-white/10 p-3 text-left"
                        style={{ backgroundColor: `var(${h.colorToken})` }}
                      >
                        <span className="text-xs font-semibold text-white">
                          {h.title}
                        </span>
                        <span className="text-xs text-white/90">
                          {done ? "✓" : "○"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "journal" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-soft)]">
                    Daily journal · {planner.selectedDate}
                  </p>
                  <p className="mt-2 text-sm text-[var(--text-primary)]">
                    &ldquo;
                    {todayJournal?.mindText ??
                      `A fresh start for ${activeYear}. Making space for what matters.`}
                    &rdquo;
                  </p>
                  <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                    Gratitude: Peaceful morning · Family & friends · Learning
                    something new
                  </div>
                </div>
              </div>
            )}

            {activeTab === "bookshelf" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <p className="font-heading mb-3 text-lg text-[var(--text-primary)]">
                    Reading shelf · {activeYear}
                  </p>
                  <div className="space-y-2.5">
                    {planner.books.map((book) => (
                      <div key={book.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {book.title}
                          </span>
                          <span className="tabular-nums text-[var(--accent-soft)]">
                            {book.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[var(--status-success)]"
                            style={{ width: `${book.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Non-overlapping Mobile Phone Mockup (stacked < xl, right-gutter anchored >= xl) */}
      <div className="relative z-10 mx-auto mt-6 w-[240px] rounded-[28px] border-2 border-white/20 bg-[#0c1428] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:w-[260px] xl:absolute xl:right-0 xl:bottom-4 xl:z-20 xl:mx-0 xl:mt-0 xl:w-[196px]">
        <div className="mb-2 flex items-center justify-between px-2 pt-0.5 text-[10px] text-[var(--text-muted)]">
          <span>9:41</span>
          <span className="h-3 w-14 rounded-full bg-black/70" aria-hidden="true" />
          <Sparkles className="h-3 w-3 text-[var(--accent-soft)]" />
        </div>

        <div className="space-y-2.5 rounded-2xl bg-[var(--bg-app)] p-2.5 transition-colors duration-300">
          <div className="flex items-center justify-between">
            <BrandLogo size="sm" />
            <span className="rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-[9px] font-semibold text-[var(--status-success)]">
              Saved
            </span>
          </div>

          {/* Mobile compact habit grid */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[10px]">
              <span className="font-semibold text-[var(--text-primary)]">
                Daily habits
              </span>
              <span className="tabular-nums text-[var(--text-muted)]">
                {completedCount}/{activeHabits.length}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {activeHabits.slice(0, 6).map((h) => {
                const done = completedIds.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() =>
                      planner.toggleHabitForDate(h.id, planner.selectedDate)
                    }
                    className="rounded-lg border border-white/10 p-1.5 text-left"
                    style={{ backgroundColor: `var(${h.colorToken})` }}
                  >
                    <div className="flex items-center justify-between">
                      <HabitFlowerIcon
                        colorToken={h.colorToken}
                        size={13}
                        bloomed
                      />
                      <span
                        className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                          done
                            ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                            : "border-white/35"
                        }`}
                      >
                        {done ? <Check className="h-2 w-2" /> : null}
                      </span>
                    </div>
                    <p className="mt-1 text-[9.5px] font-semibold text-white">
                      {h.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily balance bar */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
            <div className="mb-1 flex items-center justify-between text-[9.5px]">
              <span className="text-[var(--text-secondary)]">Daily balance</span>
              <span className="tabular-nums font-semibold text-[var(--accent-soft)]">
                {balancePct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--status-success)] transition-all duration-300"
                style={{ width: `${balancePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
