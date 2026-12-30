"use client";

import { useState } from "react";
import { Check, Link2, Plus, X } from "lucide-react";
import { useActivePlanner } from "@/store/PlannerContext";
import { Project } from "@/types/planner";

export function ProjectsView() {
  const planner = useActivePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("31 Mar 2027");
  const [milestoneDraft, setMilestoneDraft] = useState("");

  const handleToggleMilestone = (project: Project, milestoneId: string) => {
    planner.toggleProjectMilestone(project.id, milestoneId);
    const ms = project.milestones.find((m) => m.id === milestoneId);
    if (ms?.linkedTaskId) {
      planner.toggleTask(ms.linkedTaskId);
    }
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const msTitle = milestoneDraft.trim() || "First milestone";
    const taskId = `task-proj-${Date.now()}`;
    planner.addTask({
      title: msTitle,
      date: planner.selectedDate,
      time: "10:00",
      completed: false,
    });
    planner.addProject({
      title: title.trim(),
      description: description.trim() || "Focused project milestones.",
      targetDate: targetDate.trim() || "31 Mar 2027",
      status: "active",
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: msTitle,
          completed: false,
          linkedTaskId: taskId,
        },
      ],
    });
    setTitle("");
    setDescription("");
    setMilestoneDraft("");
    setModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl text-[var(--text-primary)]">
            Active projects
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Project cards with milestones linked to your calendar tasks
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </button>
      </div>

      {planner.projects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-xs text-[var(--text-muted)]">
          No projects yet. Create one to track linked milestones.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {planner.projects.map((project) => {
            const doneCount = project.milestones.filter((m) => {
              const linked = m.linkedTaskId
                ? planner.tasks.find((t) => t.id === m.linkedTaskId)
                : undefined;
              return linked ? linked.completed : m.completed;
            }).length;
            const total = Math.max(1, project.milestones.length);
            const pct = Math.round((doneCount / total) * 100);

            return (
              <section
                key={project.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {project.description}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-white/5 px-2.5 py-0.5 text-[11px] capitalize text-[var(--accent-soft)]">
                    {project.status}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>Target: {project.targetDate}</span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Milestones
                  </p>
                  {project.milestones.map((ms) => {
                    const linkedTask = ms.linkedTaskId
                      ? planner.tasks.find((t) => t.id === ms.linkedTaskId)
                      : undefined;
                    const completed = linkedTask
                      ? linkedTask.completed
                      : ms.completed;

                    return (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => handleToggleMilestone(project, ms.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-left text-xs hover:bg-white/5"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              completed
                                ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                                : "border-white/30"
                            }`}
                          >
                            {completed ? <Check className="h-2.5 w-2.5" /> : null}
                          </span>
                          <span
                            className={
                              completed
                                ? "line-through text-[var(--text-muted)]"
                                : "text-[var(--text-primary)]"
                            }
                          >
                            {ms.title}
                          </span>
                        </span>
                        {linkedTask && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--accent-soft)]">
                            <Link2 className="h-3 w-3" />
                            {linkedTask.date}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="project-modal-title"
                className="font-heading text-2xl text-[var(--text-primary)]"
              >
                New project
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3.5">
              <div>
                <label
                  htmlFor="proj-title"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="proj-desc"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Description
                </label>
                <input
                  id="proj-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="proj-target"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Target date
                  </label>
                  <input
                    id="proj-target"
                    type="text"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="proj-ms"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    First milestone
                  </label>
                  <input
                    id="proj-ms"
                    type="text"
                    placeholder="Kickoff task"
                    value={milestoneDraft}
                    onChange={(e) => setMilestoneDraft(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white"
                >
                  Create project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
