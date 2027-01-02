"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { GlassCard } from "@/components/ui/SpatialPrimitives";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { Goal, VisionItem, VisionSpan } from "@/types/planner";
import { GoalModal } from "@/components/goals/GoalModal";

const VISION_ACCENTS = [
  "#2a4b4a",
  "#694935",
  "#2e4260",
  "#51446c",
  "#583851",
  "#383b5d",
];

const VISION_SPANS: { id: VisionSpan; label: string }[] = [
  { id: "1x1", label: "Standard (1×1)" },
  { id: "2x1", label: "Wide (2×1)" },
  { id: "1x2", label: "Tall (1×2)" },
  { id: "2x2", label: "Featured (2×2)" },
];

export function GoalsView() {
  const planner = useActivePlanner();
  const { activeYear, setActiveYear } = useActiveYear();
  const { runWithUndo } = useUndoToast();
  const prefersReduced = useReducedMotion();
  const [burstMilestoneId, setBurstMilestoneId] = useState<string | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>(
    {}
  );

  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [editingVision, setEditingVision] = useState<VisionItem | null>(null);
  const [visionTitle, setVisionTitle] = useState("");
  const [visionYear, setVisionYear] = useState(activeYear);
  const [visionSpan, setVisionSpan] = useState<VisionSpan>("1x1");
  const [visionAccent, setVisionAccent] = useState("#2a4b4a");
  const [visionEmoji, setVisionEmoji] = useState("✨");
  const [visionImage, setVisionImage] = useState("");

  const scopedVisionBoard = planner.visionBoard.filter(
    (item) => item.year === activeYear
  );
  const otherVisionYears = Array.from(
    new Set(
      planner.visionBoard
        .map((v) => v.year)
        .filter((yr) => yr !== activeYear)
    )
  ).sort();

  const openVisionModal = (
    item: VisionItem | null,
    defaultMode: "affirmation" | "image" = "affirmation"
  ) => {
    setEditingVision(item);
    setVisionTitle(item ? item.title : "");
    setVisionYear(item ? item.year : activeYear);
    setVisionSpan(item?.span ?? (defaultMode === "image" ? "2x1" : "1x1"));
    setVisionAccent(item?.accentColor ?? VISION_ACCENTS[0]);
    setVisionEmoji(item?.emoji ?? (defaultMode === "image" ? "🌄" : "✨"));
    setVisionImage(item?.imageUrl ?? "");
    setVisionModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setVisionImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveVision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionTitle.trim()) return;
    const payload = {
      title: visionTitle.trim(),
      year: Number(visionYear) || activeYear,
      span: visionSpan,
      accentColor: visionAccent,
      emoji: visionEmoji.trim() || "✨",
      imageUrl: visionImage.trim() || undefined,
    };
    if (editingVision) {
      planner.updateVisionItem(editingVision.id, payload);
    } else {
      planner.addVisionItem(payload);
    }
    setVisionModalOpen(false);
  };

  const spanClass = (span?: VisionSpan): string => {
    switch (span) {
      case "2x1":
        return "sm:col-span-2";
      case "1x2":
        return "sm:row-span-2";
      case "2x2":
        return "sm:col-span-2 sm:row-span-2";
      default:
        return "";
    }
  };

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Interactive Goals with Range Sliders + Linked Milestones */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                My goals
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Drag a slider or tick milestones — progress updates automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              New goal
            </button>
          </div>

          <ul className="space-y-3.5">
            {planner.goals.map((goal) => {
              const milestones = goal.milestones ?? [];
              const draftMs = milestoneInputs[goal.id] ?? "";
              return (
                <li
                  key={goal.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {goal.title}
                      </h3>
                      <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                        Target: {goal.targetDate}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-heading tabular-nums text-2xl text-[var(--text-primary)]">
                        {goal.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal);
                          setGoalModalOpen(true);
                        }}
                        className="rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  {/* 3D Metallic-Glass Progress Rail */}
                  <div className="mt-3 space-y-2">
                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/8 shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]">
                      <motion.div
                        className="absolute inset-y-0 left-0 rounded-full"
                        initial={false}
                        animate={{ width: `${goal.progress}%` }}
                        transition={SPATIAL_SPRING}
                        style={{
                          background:
                            "linear-gradient(90deg, rgba(16,185,129,0.75) 0%, #6ee7b7 75%, #fde047 100%)",
                          boxShadow: "0 0 14px rgba(110,231,183,0.45)",
                        }}
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={goal.progress}
                        aria-label={`Progress slider for ${goal.title}`}
                        onChange={(e) =>
                          planner.updateGoal(goal.id, {
                            progress: Number(e.target.value),
                          })
                        }
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </div>
                  </div>

                  {goal.notes && (
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">
                      {goal.notes}
                    </p>
                  )}

                  {/* Linked Sub-Milestones */}
                  <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                    {milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="group flex items-center justify-between gap-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (!ms.completed) {
                              setBurstMilestoneId(ms.id);
                              window.setTimeout(() => setBurstMilestoneId(null), 650);
                            }
                            planner.toggleGoalMilestone(goal.id, ms.id);
                          }}
                          className="relative flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                            {burstMilestoneId === ms.id && !prefersReduced && (
                              <motion.span
                                initial={{ scale: 0.7, opacity: 0.9 }}
                                animate={{ scale: 2.3, opacity: 0 }}
                                transition={{ duration: 0.55, ease: "easeOut" }}
                                className="pointer-events-none absolute inset-0 rounded-full border border-emerald-300"
                              />
                            )}
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                                ms.completed
                                  ? "border-[var(--status-success)] bg-[var(--status-success)] text-white shadow-[0_0_8px_rgba(16,185,129,0.55)]"
                                  : "border-[var(--border-strong)]"
                              }`}
                            >
                              {ms.completed && <Check className="h-2.5 w-2.5" />}
                            </span>
                          </span>
                          <span
                            className={`truncate ${
                              ms.completed
                                ? "text-[var(--text-muted)] line-through"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {ms.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runWithUndo(`Removed milestone "${ms.title}"`, () =>
                              planner.deleteGoalMilestone(goal.id, ms.id)
                            )
                          }
                          aria-label={`Delete milestone ${ms.title}`}
                          className="rounded-md p-1 text-[var(--text-muted)] opacity-50 hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const title = draftMs.trim();
                        if (!title) return;
                        planner.addGoalMilestone(goal.id, title);
                        setMilestoneInputs((prev) => ({
                          ...prev,
                          [goal.id]: "",
                        }));
                      }}
                      className="flex items-center gap-2 pt-1.5"
                    >
                      <input
                        type="text"
                        value={draftMs}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        placeholder="+ Add a milestone..."
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-white/10"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right: Bento Vision Board */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                Vision board {activeYear}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Tap any tile to change words, span, or image.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openVisionModal(null, "affirmation")}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
                Affirmation
              </button>
              <button
                type="button"
                onClick={() => openVisionModal(null, "image")}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Image
              </button>
            </div>
          </div>

          {scopedVisionBoard.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-input)] p-6 text-center text-xs text-[var(--text-muted)]">
              <p>No vision tiles for {activeYear} yet.</p>
              {otherVisionYears.length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {otherVisionYears.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setActiveYear(yr)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[var(--accent-soft)] hover:bg-white/10"
                    >
                      View {yr} tiles
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid auto-rows-[110px] grid-cols-1 gap-2.5 sm:grid-cols-2">
              {scopedVisionBoard.map((item) => (
              <GlassCard
                key={item.id}
                as="div"
                maxTilt={6}
                glowRgb="253, 224, 71"
                onClick={() => openVisionModal(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openVisionModal(item);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group cursor-pointer border-white/15 p-4 text-left ${spanClass(
                  item.span
                )}`}
                style={{
                  backgroundColor: item.accentColor ?? "#2a4b4a",
                }}
              >
                {item.imageUrl && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="pointer-events-none absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute -inset-4 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                  </>
                )}

                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xl leading-none" aria-hidden="true">
                      {item.emoji ?? "✨"}
                    </span>
                    <span className="tabular-nums rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium text-white/85">
                      {item.year}
                    </span>
                  </div>

                  <p className="text-sm font-semibold leading-snug text-white">
                    {item.title}
                  </p>
                </div>
              </GlassCard>
            ))}
          </div>
          )}
        </section>
      </div>

      <GoalModal
        open={goalModalOpen}
        goal={editingGoal}
        onClose={() => setGoalModalOpen(false)}
        onSave={(data) => {
          if (editingGoal) {
            planner.updateGoal(editingGoal.id, data);
          } else {
            planner.addGoal(data);
          }
        }}
        onDelete={(id) =>
          runWithUndo("Deleted goal", () => planner.deleteGoal(id))
        }
      />

      {visionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vision-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setVisionModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="vision-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                {editingVision ? "Edit vision tile" : "Add vision tile"}
              </h2>
              <button
                type="button"
                onClick={() => setVisionModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveVision} className="space-y-3.5">
              <div>
                <label
                  htmlFor="vision-title-input"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Affirmation or caption
                </label>
                <input
                  id="vision-title-input"
                  type="text"
                  autoFocus
                  required
                  value={visionTitle}
                  onChange={(e) => setVisionTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="vision-emoji-input"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Icon / Emoji
                  </label>
                  <input
                    id="vision-emoji-input"
                    type="text"
                    value={visionEmoji}
                    onChange={(e) => setVisionEmoji(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-center text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="vision-year-input"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Year
                  </label>
                  <input
                    id="vision-year-input"
                    type="number"
                    value={visionYear}
                    onChange={(e) => setVisionYear(Number(e.target.value))}
                    className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="vision-span-select"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Tile size
                  </label>
                  <select
                    id="vision-span-select"
                    value={visionSpan}
                    onChange={(e) => setVisionSpan(e.target.value as VisionSpan)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
                  >
                    {VISION_SPANS.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Card tint
                </span>
                <div className="flex flex-wrap gap-2">
                  {VISION_ACCENTS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setVisionAccent(hex)}
                      aria-label={`Select tint ${hex}`}
                      className={`h-7 w-7 rounded-full border-2 transition-transform ${
                        visionAccent === hex
                          ? "scale-110 border-white"
                          : "border-white/20"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="vision-image-upload"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Optional photo (stored locally)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="vision-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="flex-1 text-xs text-[var(--text-muted)]"
                  />
                  {visionImage && (
                    <button
                      type="button"
                      onClick={() => setVisionImage("")}
                      className="text-xs text-rose-300 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingVision ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingVision;
                      runWithUndo(`Deleted vision "${target.title}"`, () =>
                        planner.deleteVisionItem(target.id)
                      );
                      setVisionModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
