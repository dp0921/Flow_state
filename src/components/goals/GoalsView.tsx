"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useActivePlanner } from "@/store/PlannerContext";
import { Goal, VisionItem } from "@/types/planner";
import { GoalModal } from "@/components/goals/GoalModal";

export function GoalsView() {
  const planner = useActivePlanner();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [editingVision, setEditingVision] = useState<VisionItem | null>(null);
  const [visionTitle, setVisionTitle] = useState("");
  const [visionYear, setVisionYear] = useState(2027);

  const openVisionModal = (item: VisionItem | null) => {
    setEditingVision(item);
    setVisionTitle(item ? item.title : "");
    setVisionYear(item ? item.year : 2027);
    setVisionModalOpen(true);
  };

  const handleSaveVision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionTitle.trim()) return;
    if (editingVision) {
      planner.updateVisionItem(editingVision.id, {
        title: visionTitle.trim(),
        year: Number(visionYear) || 2027,
      });
    } else {
      planner.addVisionItem({
        title: visionTitle.trim(),
        year: Number(visionYear) || 2027,
      });
    }
    setVisionModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: My goals */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              My goals
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)]">
            {planner.goals.map((goal) => (
              <li key={goal.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {goal.title}
                    </h3>
                    <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                      {goal.targetDate} · {goal.progress}%
                    </p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                    {goal.notes && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        {goal.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingGoal(goal);
                      setGoalModalOpen(true);
                    }}
                    className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                  >
                    Edit
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Right: Vision board */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              Vision board
            </h2>
            <button
              type="button"
              onClick={() => openVisionModal(null)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <ul className="space-y-2.5">
            {planner.visionBoard.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-4 py-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                    {item.year}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openVisionModal(item)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
                >
                  Edit
                </button>
              </li>
            ))}
          </ul>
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
        onDelete={(id) => planner.deleteGoal(id)}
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
                {editingVision ? "Edit vision item" : "Add vision item"}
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
            <form onSubmit={handleSaveVision} className="space-y-4">
              <div>
                <label
                  htmlFor="vision-title-input"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Aspiration
                </label>
                <input
                  id="vision-title-input"
                  type="text"
                  autoFocus
                  required
                  value={visionTitle}
                  onChange={(e) => setVisionTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="vision-year-input"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Year
                </label>
                <input
                  id="vision-year-input"
                  type="number"
                  value={visionYear}
                  onChange={(e) => setVisionYear(Number(e.target.value))}
                  className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                {editingVision ? (
                  <button
                    type="button"
                    onClick={() => {
                      planner.deleteVisionItem(editingVision.id);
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
