"use client";

import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Check,
  Columns3,
  GanttChart,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { computeProjectProgress } from "@/lib/projectProgress";
import { useActiveYear } from "@/store/ActiveYearContext";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { Project, ProjectStatus } from "@/types/planner";

type KanbanColumnId = "not_started" | "active" | "blocked" | "completed";

const KANBAN_COLUMNS: {
  id: KanbanColumnId;
  label: string;
  dotClass: string;
}[] = [
  { id: "not_started", label: "Not Started", dotClass: "bg-slate-400" },
  { id: "active", label: "Active", dotClass: "bg-[var(--accent-soft)]" },
  { id: "blocked", label: "Blocked", dotClass: "bg-amber-400" },
  { id: "completed", label: "Completed", dotClass: "bg-[var(--status-success)]" },
];

function normalizeKanbanStatus(status: ProjectStatus): KanbanColumnId {
  if (status === "paused") return "blocked";
  if (
    status === "not_started" ||
    status === "active" ||
    status === "blocked" ||
    status === "completed"
  ) {
    return status;
  }
  return "active";
}

interface ProjectsViewProps {
  onSelectProjectForAi?: (projectId: string) => void;
}

export function ProjectsView({ onSelectProjectForAi }: ProjectsViewProps) {
  const planner = useActivePlanner();
  const { activeYear } = useActiveYear();
  const { runWithUndo } = useUndoToast();

  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [showArchived, setShowArchived] = useState(false);

  // Create / Edit Project Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState(`31 Mar ${activeYear}`);
  const [status, setStatus] = useState<ProjectStatus>("active");
  const [milestoneDraft, setMilestoneDraft] = useState("");

  // Inline milestone drafts keyed by projectId
  const [msInputs, setMsInputs] = useState<
    Record<string, { title: string; date: string }>
  >({});

  // Confirm dialogs for Archive & Delete
  const [confirmArchive, setConfirmArchive] = useState<Project | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  // Kanban drag-and-drop
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);

  const archivedCount = planner.projects.filter((p) => p.archived).length;
  const visibleProjects = planner.projects.filter((p) =>
    showArchived ? Boolean(p.archived) : !p.archived
  );

  const openCreateModal = () => {
    setEditingProject(null);
    setTitle("");
    setDescription("");
    setTargetDate(`31 Mar ${activeYear}`);
    setStatus("active");
    setMilestoneDraft("");
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    onSelectProjectForAi?.(project.id);
    setEditingProject(project);
    setTitle(project.title);
    setDescription(project.description);
    setTargetDate(project.targetDate);
    setStatus(normalizeKanbanStatus(project.status));
    setMilestoneDraft("");
    setModalOpen(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    if (editingProject) {
      planner.updateProject(editingProject.id, {
        title: trimmedTitle,
        description:
          description.trim() || "Focused project milestones.",
        targetDate: targetDate.trim() || `31 Mar ${activeYear}`,
        status,
      });
    } else {
      const projectId = planner.addProject({
        title: trimmedTitle,
        description:
          description.trim() || "Focused project milestones.",
        targetDate: targetDate.trim() || `31 Mar ${activeYear}`,
        status,
        archived: false,
        milestones: [],
      });
      const initialMs = milestoneDraft.trim();
      if (initialMs) {
        planner.addProjectMilestone(
          projectId,
          initialMs,
          planner.selectedDate
        );
      }
    }
    setModalOpen(false);
  };

  const handleAddInlineMilestone = (projectId: string, e: React.FormEvent) => {
    e.preventDefault();
    const entry = msInputs[projectId];
    if (!entry?.title.trim()) return;
    planner.addProjectMilestone(
      projectId,
      entry.title.trim(),
      entry.date.trim() || undefined
    );
    setMsInputs((prev) => ({
      ...prev,
      [projectId]: { title: "", date: "" },
    }));
  };

  const renderProjectCard = (project: Project, compact = false) => {
    const linkedTasks = planner.tasks.filter((t) => t.projectId === project.id);
    const pct = computeProjectProgress(project.id, planner.tasks);
    const draft = msInputs[project.id] ?? { title: "", date: "" };
    const colStatus = normalizeKanbanStatus(project.status);

    return (
      <section
        key={project.id}
        draggable={viewMode === "kanban"}
        onClick={() => onSelectProjectForAi?.(project.id)}
        onDragStart={() => setDraggedProjectId(project.id)}
        onDragEnd={() => setDraggedProjectId(null)}
        className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors hover:border-[var(--border-strong)] ${
          draggedProjectId === project.id ? "opacity-60" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {project.title}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {project.description}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openEditModal(project)}
              aria-label={`Edit project ${project.title}`}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmArchive(project)}
              aria-label={
                project.archived
                  ? `Restore project ${project.title}`
                  : `Archive project ${project.title}`
              }
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-amber-300"
            >
              {project.archived ? (
                <ArchiveRestore className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(project)}
              aria-label={`Delete project ${project.title}`}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Status selector + dynamic task progress */}
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[var(--accent-soft)]" />
              {project.targetDate}
            </span>
            <select
              value={colStatus}
              onChange={(e) =>
                planner.updateProject(project.id, {
                  status: e.target.value as ProjectStatus,
                })
              }
              aria-label={`Status for ${project.title}`}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
            >
              {KANBAN_COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-muted)]">
                Task rollup ({linkedTasks.filter((t) => t.completed).length}/
                {linkedTasks.length})
              </span>
              <span className="tabular-nums font-semibold text-[var(--status-success)]">
                {pct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Inline Milestones */}
        <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Milestones ({project.milestones.length})
          </p>

          {project.milestones.map((ms) => {
            const linkedTask = ms.linkedTaskId
              ? planner.tasks.find((t) => t.id === ms.linkedTaskId)
              : undefined;
            const completed = linkedTask ? linkedTask.completed : ms.completed;

            return (
              <div
                key={ms.id}
                className="group flex items-start justify-between gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    planner.toggleProjectMilestone(project.id, ms.id)
                  }
                  className="flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      completed
                        ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                        : "border-white/30"
                    }`}
                  >
                    {completed ? <Check className="h-2.5 w-2.5" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block leading-snug whitespace-normal break-words ${
                        completed
                          ? "line-through text-[var(--text-muted)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {ms.title}
                    </span>
                    {(ms.targetDate || linkedTask?.date) && (
                      <span className="tabular-nums mt-0.5 inline-flex items-center gap-1 text-[10px] text-[var(--accent-soft)]">
                        <Link2 className="h-2.5 w-2.5" />
                        {ms.targetDate || linkedTask?.date}
                      </span>
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    planner.deleteProjectMilestone(project.id, ms.id)
                  }
                  aria-label={`Delete milestone ${ms.title}`}
                  className="mt-0.5 shrink-0 rounded p-0.5 text-[var(--text-muted)] opacity-50 hover:text-rose-300 group-hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          <form
            onSubmit={(e) => handleAddInlineMilestone(project.id, e)}
            className="mt-2 flex flex-wrap items-center gap-1.5 pt-1"
          >
            <input
              type="text"
              value={draft.title}
              onChange={(e) =>
                setMsInputs((prev) => ({
                  ...prev,
                  [project.id]: { ...draft, title: e.target.value },
                }))
              }
              placeholder="+ Add milestone..."
              aria-label={`New milestone for ${project.title}`}
              className="min-w-[110px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {!compact && (
              <input
                type="date"
                value={draft.date}
                onChange={(e) =>
                  setMsInputs((prev) => ({
                    ...prev,
                    [project.id]: { ...draft, date: e.target.value },
                  }))
                }
                aria-label={`Milestone deadline for ${project.title}`}
                className="tabular-nums rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
              />
            )}
            <button
              type="submit"
              className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-white/10"
            >
              Add
            </button>
          </form>
        </div>
      </section>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl text-[var(--text-primary)]">
            {showArchived ? "Archived projects" : "Projects & Delivery"}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Kanban workflow, Gantt timeline, inline milestones, and automatic calendar task progress rollup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs"
            role="group"
            aria-label="Project view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              aria-pressed={viewMode === "kanban"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                viewMode === "kanban"
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <GanttChart className="h-3.5 w-3.5" />
              List / Gantt
            </button>
          </div>

          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              aria-pressed={showArchived}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/5"
            >
              <Archive className="h-3.5 w-3.5" />
              {showArchived ? "Active projects" : `Archived (${archivedCount})`}
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New project
          </button>
        </div>
      </div>

      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-xs text-[var(--text-muted)]">
          {showArchived
            ? "No archived projects."
            : "No projects yet. Create one to track linked milestones across Kanban & Gantt."}
        </div>
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KANBAN_COLUMNS.map((col) => {
            const colProjects = visibleProjects.filter(
              (p) => normalizeKanbanStatus(p.status) === col.id
            );
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedProjectId) {
                    planner.updateProject(draggedProjectId, { status: col.id });
                    setDraggedProjectId(null);
                  }
                }}
                className="flex min-h-[260px] flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)]/75 p-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <span className={`h-2 w-2 rounded-full ${col.dotClass}`} />
                    {col.label}
                  </span>
                  <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[10.5px] text-[var(--text-muted)]">
                    {colProjects.length}
                  </span>
                </div>

                {colProjects.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--border-subtle)] px-3 py-6 text-center text-[11px] text-[var(--text-muted)]">
                    Drag a project here
                  </p>
                ) : (
                  <div className="space-y-3">
                    {colProjects.map((p) => renderProjectCard(p, true))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* List / Gantt Timeline View */
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5">
            <h3 className="font-heading mb-3 text-lg text-[var(--text-primary)]">
              Timeline & Delivery Gantt
            </h3>
            <div className="space-y-3">
              {visibleProjects.map((project) => {
                const pct = computeProjectProgress(project.id, planner.tasks);
                const colLabel =
                  KANBAN_COLUMNS.find(
                    (c) => c.id === normalizeKanbanStatus(project.status)
                  )?.label ?? "Active";
                return (
                  <div
                    key={project.id}
                    className="grid grid-cols-1 items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 md:grid-cols-12"
                  >
                    <div className="md:col-span-4">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {project.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {colLabel} · Due {project.targetDate}
                      </p>
                    </div>
                    <div className="md:col-span-6">
                      <div className="relative h-5 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--status-success)] transition-all duration-300"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                        <span className="tabular-nums absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-white">
                          {pct}% ({project.milestones.length} milestones)
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-end gap-1.5 md:col-span-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-white/5"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleProjects.map((p) => renderProjectCard(p, false))}
          </div>
        </div>
      )}

      {/* Create / Edit Project Modal */}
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
                {editingProject ? "Edit project" : "New project"}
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
            <form onSubmit={handleSaveProject} className="space-y-3.5">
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
                    htmlFor="proj-status"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Column status
                  </label>
                  <select
                    id="proj-status"
                    value={normalizeKanbanStatus(status)}
                    onChange={(e) =>
                      setStatus(e.target.value as ProjectStatus)
                    }
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  >
                    {KANBAN_COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {!editingProject && (
                <div>
                  <label
                    htmlFor="proj-ms"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    First milestone (optional)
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
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white"
                >
                  {editingProject ? "Save changes" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive / Restore Confirmation Modal */}
      {confirmArchive && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-proj-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setConfirmArchive(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl">
            <h3
              id="archive-proj-title"
              className="font-heading text-xl text-[var(--text-primary)]"
            >
              {confirmArchive.archived ? "Restore project?" : "Archive project?"}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {confirmArchive.archived
                ? `Move "${confirmArchive.title}" back to your active Kanban board.`
                : `Hide "${confirmArchive.title}" from your active board while preserving its milestones and tasks.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmArchive(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = confirmArchive;
                  const nextArchived = !p.archived;
                  planner.updateProject(p.id, { archived: nextArchived });
                  setConfirmArchive(null);
                  runWithUndo(
                    nextArchived
                      ? `Archived "${p.title}"`
                      : `Restored "${p.title}"`,
                    () => planner.updateProject(p.id, { archived: !nextArchived })
                  );
                }}
                className="rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                {confirmArchive.archived ? "Restore" : "Confirm archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-proj-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setConfirmDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-rose-500/35 bg-[var(--bg-card)] p-5 shadow-2xl">
            <h3
              id="delete-proj-title"
              className="font-heading text-xl text-[var(--text-primary)]"
            >
              Delete project?
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              This will permanently remove &ldquo;{confirmDelete.title}&rdquo; and its linked project tasks.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = confirmDelete;
                  setConfirmDelete(null);
                  runWithUndo(`Deleted "${p.title}"`, () =>
                    planner.deleteProject(p.id)
                  );
                }}
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
