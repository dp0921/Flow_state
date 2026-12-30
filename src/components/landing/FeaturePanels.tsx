"use client";

import { BookshelfView } from "@/components/bookshelf/BookshelfView";
import { HabitsView } from "@/components/habits/HabitsView";
import { JournalView } from "@/components/journal/JournalView";
import { OverviewView } from "@/components/overview/OverviewView";

const PANELS = [
  {
    num: "01",
    module: "Overview",
    title: "Plan your day",
    subtitle:
      "A live atmospheric overview with your habit garden, week strip, hydration glass, and sleep arc.",
    render: () => <OverviewView onNavigate={() => {}} />,
  },
  {
    num: "02",
    module: "Habits",
    title: "Build consistent habits",
    subtitle:
      "Check off daily routines in your garden and watch your 84-day emerald consistency grid grow.",
    render: () => <HabitsView />,
  },
  {
    num: "03",
    module: "Journal",
    title: "Reflect and reset",
    subtitle:
      "Capture daily thoughts alongside three gratitude prompts and revisit past reflections anytime.",
    render: () => <JournalView />,
  },
  {
    num: "04",
    module: "Bookshelf",
    title: "Make time for reading",
    subtitle:
      "Tap any colour-coded spine on your wooden reading shelf to update progress and track your list.",
    render: () => <BookshelfView />,
  },
];

export function FeaturePanels() {
  return (
    <section
      id="features"
      className="relative z-10 mx-auto max-w-7xl space-y-10 px-4 py-12 md:px-8 md:py-16"
    >
      <div className="max-w-xl">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--accent-soft)]">
          EVERY SPACE IN ONE CALM WORKSPACE
        </p>
        <h2 className="font-heading mt-2 text-3xl text-[var(--text-primary)] sm:text-4xl">
          Designed to feel calm, tactile, and yours.
        </h2>
      </div>

      <div className="space-y-8">
        {PANELS.map((panel) => (
          <article
            key={panel.num}
            className="overflow-hidden rounded-3xl border border-[var(--accent-soft)]/20 bg-[var(--bg-app)]/85 shadow-[0_20px_60px_-20px_rgba(67,98,195,0.3)] backdrop-blur-sm"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] bg-white/[0.02] px-5 py-4 sm:flex-row sm:items-center md:px-7">
              <div className="flex items-center gap-3.5">
                <span className="tabular-nums inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--accent-soft)]/35 bg-[var(--accent-primary)]/20 text-xs font-bold text-[var(--accent-soft)]">
                  {panel.num}
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-soft)]">
                    {panel.module}
                  </p>
                  <h3 className="font-heading text-2xl text-[var(--text-primary)]">
                    {panel.title}
                  </h3>
                </div>
              </div>
              <p className="max-w-md text-xs text-[var(--text-secondary)]">
                {panel.subtitle}
              </p>
            </div>

            <div className="bg-[var(--bg-app)]/60">{panel.render()}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
