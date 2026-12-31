"use client";

import { useState } from "react";
import {
  BookOpen,
  Download,
  FileText,
  Moon,
  PencilLine,
  Smile,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/finance";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useActivePlanner } from "@/store/PlannerContext";

const MOOD_LABELS = ["—", "Low", "Tired", "Okay", "Good", "Great"];
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const;
type QuarterId = (typeof QUARTERS)[number];

interface SparklineProps {
  values: number[];
  strokeColor: string;
  label: string;
  formatVal?: (v: number) => string;
}

function InteractiveSparkline({
  values,
  strokeColor,
  label,
  formatVal = (v) => String(Math.round(v * 10) / 10),
}: SparklineProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 180;
  const h = 42;
  const pad = 4;
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, 1);
  const span = Math.max(1e-6, maxVal - minVal);

  const points = values.map((v, idx) => {
    const x = pad + (idx / 11) * (w - pad * 2);
    const y = h - pad - ((v - minVal) / span) * (h - pad * 2);
    return { x, y, v };
  });

  const polylinePts = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPts = `${pad},${h - pad} ${polylinePts} ${w - pad},${h - pad}`;

  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
        <span>12-month trend</span>
        <span className="tabular-nums font-medium text-[var(--text-secondary)]">
          {hoverIdx !== null
            ? `${MONTH_LABELS[hoverIdx]}: ${formatVal(values[hoverIdx])}`
            : "Jan–Dec"}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-11 w-full overflow-visible"
        role="img"
        aria-label={`${label} 12-month sparkline`}
      >
        <polygon points={areaPts} fill={strokeColor} fillOpacity="0.14" />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePts}
        />
        {points.map((pt, idx) => (
          <g key={MONTH_LABELS[idx]}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === idx ? 4 : 2.2}
              fill={hoverIdx === idx ? "#ffffff" : strokeColor}
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={7}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
              onFocus={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function YearReviewView() {
  const planner = useActivePlanner();
  const { activeYear } = useActiveYear();
  const yearPrefix = String(activeYear);

  // Quarterly Reflection Modal State (stored cleanly in planner.notes)
  const [reflectionQuarter, setReflectionQuarter] = useState<QuarterId | null>(
    null
  );
  const [energyText, setEnergyText] = useState("");
  const [frictionText, setFrictionText] = useState("");
  const [lessonsText, setLessonsText] = useState("");
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const activeHabits = planner.habits.filter((h) => !h.archived);
  const yearLogs = planner.habitLogs.filter((l) => l.date.startsWith(yearPrefix));
  const totalCheckins = yearLogs.reduce(
    (sum, log) => sum + log.completedHabitIds.length,
    0
  );
  const possibleCheckins = Math.max(
    1,
    yearLogs.length * Math.max(1, activeHabits.length)
  );
  const habitConsistencyPct =
    yearLogs.length === 0
      ? 0
      : Math.min(100, Math.round((totalCheckins / possibleCheckins) * 100));

  const booksFinished = planner.books.filter(
    (b) => b.progressPercent >= 100
  ).length;

  const goalsCompleted = planner.goals.filter((g) => g.progress >= 100).length;
  const avgGoalProgress =
    planner.goals.length === 0
      ? 0
      : Math.round(
          planner.goals.reduce((s, g) => s + g.progress, 0) /
            planner.goals.length
        );

  const totalSaved = planner.transactions
    .filter((t) => t.date.startsWith(yearPrefix) && t.type === "savings")
    .reduce((s, t) => s + t.amount, 0);

  const yearWellness = planner.wellnessDays.filter((w) =>
    w.date.startsWith(yearPrefix)
  );
  const avgSleep =
    yearWellness.length === 0
      ? 0
      : yearWellness.reduce((s, w) => s + w.sleepHours, 0) /
        yearWellness.length;

  const moodDays = yearWellness.filter((w) => typeof w.mood === "number");
  const avgMoodNum =
    moodDays.length === 0
      ? 0
      : moodDays.reduce((s, w) => s + (w.mood ?? 0), 0) / moodDays.length;
  const avgMoodLabel =
    avgMoodNum > 0 ? MOOD_LABELS[Math.round(avgMoodNum)] ?? "Good" : "No logs";

  // Build 12 monthly series for SVG sparklines
  const months = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, "0");
    return `${yearPrefix}-${mm}`;
  });

  const habitSeries = months.map((m) => {
    const mLogs = yearLogs.filter((l) => l.date.startsWith(m));
    if (mLogs.length === 0) return 0;
    const done = mLogs.reduce((s, l) => s + l.completedHabitIds.length, 0);
    return Math.min(
      100,
      Math.round((done / (mLogs.length * Math.max(1, activeHabits.length))) * 100)
    );
  });

  const booksSeries = months.map(
    (m) =>
      planner.books.filter(
        (b) => b.progressPercent >= 100 && b.updatedAt.startsWith(m)
      ).length
  );

  const goalsSeries = months.map((m, idx) => {
    const monthDoneTasks = planner.tasks.filter(
      (t) => t.date.startsWith(m) && t.completed
    ).length;
    return monthDoneTasks > 0
      ? Math.min(100, monthDoneTasks * 15)
      : idx === 0
      ? avgGoalProgress
      : 0;
  });

  const savingsSeries = months.map((m) =>
    planner.transactions
      .filter((t) => t.date.startsWith(m) && t.type === "savings")
      .reduce((s, t) => s + t.amount, 0)
  );

  const sleepSeries = months.map((m) => {
    const mWell = yearWellness.filter((w) => w.date.startsWith(m));
    if (mWell.length === 0) return 0;
    return (
      Math.round(
        (mWell.reduce((s, w) => s + w.sleepHours, 0) / mWell.length) * 10
      ) / 10
    );
  });

  const moodSeries = months.map((m) => {
    const mMood = moodDays.filter((w) => w.date.startsWith(m));
    if (mMood.length === 0) return 0;
    return (
      Math.round(
        (mMood.reduce((s, w) => s + (w.mood ?? 0), 0) / mMood.length) * 10
      ) / 10
    );
  });

  const cards = [
    {
      label: "Habit consistency",
      value: `${habitConsistencyPct}%`,
      sub: `${totalCheckins} check-ins across ${yearLogs.length} logged days`,
      icon: Sparkles,
      accent: "text-emerald-300",
      stroke: "#34d399",
      series: habitSeries,
      formatVal: (v: number) => `${v}%`,
    },
    {
      label: "Books finished",
      value: `${booksFinished} / ${planner.books.length}`,
      sub: "Completed on your reading shelf",
      icon: BookOpen,
      accent: "text-sky-300",
      stroke: "#38bdf8",
      series: booksSeries,
      formatVal: (v: number) => `${v} books`,
    },
    {
      label: "Goals completed",
      value: `${goalsCompleted} / ${planner.goals.length}`,
      sub: `${avgGoalProgress}% average goal progress`,
      icon: Target,
      accent: "text-[var(--accent-soft)]",
      stroke: "#818cf8",
      series: goalsSeries,
      formatVal: (v: number) => `${v}%`,
    },
    {
      label: "Total saved",
      value: formatCurrency(totalSaved, planner.settings.currencySymbol),
      sub: `Recorded savings in ${yearPrefix}`,
      icon: Wallet,
      accent: "text-emerald-300",
      stroke: "#10b981",
      series: savingsSeries,
      formatVal: (v: number) =>
        formatCurrency(v, planner.settings.currencySymbol),
    },
    {
      label: "Average sleep",
      value: `${avgSleep.toFixed(1)} h`,
      sub: `Across ${yearWellness.length} wellness days`,
      icon: Moon,
      accent: "text-violet-300",
      stroke: "#a78bfa",
      series: sleepSeries,
      formatVal: (v: number) => `${v.toFixed(1)}h`,
    },
    {
      label: "Average mood",
      value: avgMoodNum > 0 ? `${avgMoodNum.toFixed(1)} / 5` : "—",
      sub: `Typical mood: ${avgMoodLabel}`,
      icon: Smile,
      accent: "text-amber-300",
      stroke: "#fbbf24",
      series: moodSeries,
      formatVal: (v: number) => `${v.toFixed(1)}/5`,
    },
  ];

  // Parse quarterly reflections stored inside planner.notes
  const noteTitleForQuarter = (q: QuarterId) =>
    `${activeYear} · ${q} Reflection`;

  const parseQuarterNote = (q: QuarterId) => {
    const found = (planner.notes ?? []).find(
      (n) => n.title === noteTitleForQuarter(q)
    );
    if (!found) return null;
    const energy =
      found.body.match(/Energy:\s*([\s\S]*?)(?:\nFriction:|$)/)?.[1]?.trim() ??
      "";
    const friction =
      found.body.match(/Friction:\s*([\s\S]*?)(?:\nLessons:|$)/)?.[1]?.trim() ??
      "";
    const lessons =
      found.body.match(/Lessons:\s*([\s\S]*)$/)?.[1]?.trim() ?? "";
    return { id: found.id, energy, friction, lessons };
  };

  const openQuarterModal = (q: QuarterId) => {
    const existing = parseQuarterNote(q);
    setEnergyText(existing?.energy ?? "");
    setFrictionText(existing?.friction ?? "");
    setLessonsText(existing?.lessons ?? "");
    setReflectionQuarter(q);
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionQuarter) return;
    const noteTitle = noteTitleForQuarter(reflectionQuarter);
    const body = `Energy: ${energyText.trim() || "—"}\nFriction: ${frictionText.trim() || "—"}\nLessons: ${lessonsText.trim() || "—"}`;
    const existing = (planner.notes ?? []).find((n) => n.title === noteTitle);
    if (existing) {
      planner.updateNote(existing.id, { body });
    } else {
      planner.addNote(noteTitle, body);
    }
    setReflectionQuarter(null);
  };

  // Export branded dark-slate Annual Report Card PNG via HTML5 Canvas
  const handleExportPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 675);
    grad.addColorStop(0, "#0b1326");
    grad.addColorStop(1, "#111c3a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 675);

    // Card border & header
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 1144, 619);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText(`FLOW_STATE · ${activeYear} ANNUAL REPORT CARD`, 64, 82);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 40px Georgia, serif";
    ctx.fillText(`${activeYear} in review — ${planner.settings.name}`, 64, 134);

    // 6 KPI tiles in 3x2 grid
    cards.forEach((card, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 64 + col * 365;
      const y = 175 + row * 210;

      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.fillRect(x, y, 340, 180);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.strokeRect(x, y, 340, 180);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText(card.label, x + 22, y + 36);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 36px system-ui, sans-serif";
      ctx.fillText(card.value, x + 22, y + 90);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "400 13px system-ui, sans-serif";
      ctx.fillText(card.sub.slice(0, 42), x + 22, y + 124);

      // Sparkline preview bars
      const maxS = Math.max(...card.series, 1);
      card.series.forEach((v, mIdx) => {
        const barH = Math.max(4, Math.round((v / maxS) * 26));
        ctx.fillStyle = card.stroke;
        ctx.fillRect(x + 22 + mIdx * 24, y + 162 - barH, 16, barH);
      });
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.fillText(
      `Generated locally by flow_state · IndexedDB privacy-first planner`,
      64,
      622
    );

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `flow-state-${activeYear}-annual-report.png`;
    a.click();

    setExportNotice(`Downloaded ${activeYear} Annual Report PNG ✓`);
    window.setTimeout(() => setExportNotice(null), 3000);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-[var(--accent-soft)]">
            ANNUAL SUMMARY · {activeYear}
          </p>
          <h2 className="font-heading mt-1 text-3xl text-[var(--text-primary)]">
            {activeYear} in review, {planner.settings.name}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Interactive 12-month sparklines, quarterly reflections, and exportable annual report card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {exportNotice && (
            <span
              role="status"
              className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-3 py-1.5 text-xs font-medium text-[var(--status-success)]"
            >
              {exportNotice}
            </span>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/10"
          >
            <FileText className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
            Save / Print PDF
          </button>
        </div>
      </section>

      {/* 6 KPI Cards with 12-month Interactive SVG Sparklines */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <section
              key={card.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <p className="tabular-nums mt-3 text-3xl font-semibold text-[var(--text-primary)]">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {card.sub}
              </p>
              <InteractiveSparkline
                values={card.series}
                strokeColor={card.stroke}
                label={card.label}
                formatVal={card.formatVal}
              />
            </section>
          );
        })}
      </div>

      {/* Quarterly Structured Reflections */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-2xl text-[var(--text-primary)]">
              Quarterly Reflections · {activeYear}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Structured check-ins saved straight into your local Notebook.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUARTERS.map((q) => {
            const parsed = parseQuarterNote(q);
            return (
              <div
                key={q}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--accent-soft)]">
                      {q} {activeYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => openQuarterModal(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-white/10"
                    >
                      <PencilLine className="h-3 w-3" />
                      {parsed ? "Edit" : "Reflect"}
                    </button>
                  </div>
                  {parsed ? (
                    <div className="mt-2.5 space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                      <p className="line-clamp-2">
                        <strong className="text-[var(--text-primary)]">
                          Energy:
                        </strong>{" "}
                        {parsed.energy}
                      </p>
                      <p className="line-clamp-2">
                        <strong className="text-[var(--text-primary)]">
                          Friction:
                        </strong>{" "}
                        {parsed.friction}
                      </p>
                      <p className="line-clamp-2">
                        <strong className="text-[var(--text-primary)]">
                          Lessons:
                        </strong>{" "}
                        {parsed.lessons}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                      No reflection recorded for {q} yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quarterly Reflection Modal */}
      {reflectionQuarter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quarter-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setReflectionQuarter(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="quarter-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                {reflectionQuarter} {activeYear} Reflection
              </h3>
              <button
                type="button"
                onClick={() => setReflectionQuarter(null)}
                aria-label="Close reflection modal"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReflection} className="space-y-3.5">
              <div>
                <label
                  htmlFor="reflect-energy"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  What gave you energy?
                </label>
                <textarea
                  id="reflect-energy"
                  rows={2}
                  value={energyText}
                  onChange={(e) => setEnergyText(e.target.value)}
                  placeholder="Habits, people, projects that energized you..."
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="reflect-friction"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  What friction slowed you down?
                </label>
                <textarea
                  id="reflect-friction"
                  rows={2}
                  value={frictionText}
                  onChange={(e) => setFrictionText(e.target.value)}
                  placeholder="Bottlenecks, distractions, over-commitments..."
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="reflect-lessons"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Core lessons learned
                </label>
                <textarea
                  id="reflect-lessons"
                  rows={2}
                  value={lessonsText}
                  onChange={(e) => setLessonsText(e.target.value)}
                  placeholder="Key takeaways to carry into next quarter..."
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReflectionQuarter(null)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  Save reflection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
