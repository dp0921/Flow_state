/**
 * Compute dynamic completion percentage from calendar/project tasks sharing projectId.
 */
export function computeProjectProgress(
  projectId: string,
  tasks: Array<{ projectId?: string; completed: boolean }>
): number {
  const linked = tasks.filter((t) => t.projectId === projectId);
  if (linked.length === 0) return 0;
  const done = linked.filter((t) => t.completed).length;
  return Math.round((done / linked.length) * 100);
}
