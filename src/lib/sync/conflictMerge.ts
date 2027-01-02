import { PlannerDataPayload } from "@/types/planner";

function mergeByKeyLatest<T>(
  localItems: T[],
  remoteItems: T[],
  getKey: (item: T) => string,
  pickNewer?: (a: T, b: T) => T
): T[] {
  const map = new Map<string, T>();
  for (const r of remoteItems) {
    map.set(getKey(r), r);
  }
  for (const l of localItems) {
    const key = getKey(l);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, l);
    } else if (pickNewer) {
      map.set(key, pickNewer(l, existing));
    } else {
      map.set(key, l);
    }
  }
  return Array.from(map.values());
}

function pickByUpdatedAt<T extends { updatedAt?: string }>(a: T, b: T): T {
  const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
  const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
  return ta >= tb ? a : b;
}

/**
 * Deterministic per-record merge across devices so multi-device sync preserves
 * edits from both devices without blindly overwriting an entire store.
 */
export function mergePlannerPayloads(
  local: PlannerDataPayload,
  remote: PlannerDataPayload
): PlannerDataPayload {
  return {
    version: Math.max(local.version ?? 2, remote.version ?? 2),
    habits: mergeByKeyLatest(local.habits, remote.habits, (h) => h.id),
    habitLogs: mergeByKeyLatest(
      local.habitLogs,
      remote.habitLogs,
      (l) => l.date,
      (a, b) => ({
        date: a.date,
        completedHabitIds: Array.from(
          new Set([...a.completedHabitIds, ...b.completedHabitIds])
        ),
      })
    ),
    tasks: mergeByKeyLatest(
      local.tasks,
      remote.tasks,
      (t) => t.id,
      pickByUpdatedAt
    ),
    goals: mergeByKeyLatest(local.goals, remote.goals, (g) => g.id, (a, b) =>
      a.progress >= b.progress ? a : b
    ),
    visionBoard: mergeByKeyLatest(
      local.visionBoard,
      remote.visionBoard,
      (v) => v.id
    ),
    wellnessDays: mergeByKeyLatest(
      local.wellnessDays,
      remote.wellnessDays,
      (w) => w.date,
      (a, b) => ({
        date: a.date,
        waterGlasses: Math.max(a.waterGlasses, b.waterGlasses),
        sleepHours: a.sleepHours || b.sleepHours,
        mood: a.mood ?? b.mood,
        energyPercent: Math.max(a.energyPercent, b.energyPercent),
      })
    ),
    journalEntries: mergeByKeyLatest(
      local.journalEntries,
      remote.journalEntries,
      (j) => j.date,
      pickByUpdatedAt
    ),
    books: mergeByKeyLatest(
      local.books,
      remote.books,
      (b) => b.id,
      pickByUpdatedAt
    ),
    transactions: mergeByKeyLatest(
      local.transactions,
      remote.transactions,
      (t) => t.id
    ),
    projects: mergeByKeyLatest(local.projects, remote.projects, (p) => p.id),
    scheduleBlocks: mergeByKeyLatest(
      local.scheduleBlocks ?? [],
      remote.scheduleBlocks ?? [],
      (s) => s.id,
      pickByUpdatedAt
    ),
    groceries: mergeByKeyLatest(
      local.groceries ?? [],
      remote.groceries ?? [],
      (g) => g.id
    ),
    mealPlans: mergeByKeyLatest(
      local.mealPlans ?? [],
      remote.mealPlans ?? [],
      (m) => m.date
    ),
    routines: mergeByKeyLatest(
      local.routines ?? [],
      remote.routines ?? [],
      (r) => r.id,
      (a, b) => ({
        ...a,
        completedDates: Array.from(
          new Set([...a.completedDates, ...b.completedDates])
        ),
      })
    ),
    supplements: mergeByKeyLatest(
      local.supplements ?? [],
      remote.supplements ?? [],
      (s) => s.id,
      (a, b) => ({
        ...a,
        takenDates: Array.from(new Set([...a.takenDates, ...b.takenDates])),
      })
    ),
    workouts: mergeByKeyLatest(
      local.workouts ?? [],
      remote.workouts ?? [],
      (w) => w.id
    ),
    notes: mergeByKeyLatest(
      local.notes ?? [],
      remote.notes ?? [],
      (n) => n.id,
      pickByUpdatedAt
    ),
    bills: mergeByKeyLatest(
      local.bills ?? [],
      remote.bills ?? [],
      (b) => b.id,
      (a, b) => ({
        ...a,
        paidMonths: Array.from(new Set([...a.paidMonths, ...b.paidMonths])),
      })
    ),
    assistantMessages: mergeByKeyLatest(
      local.assistantMessages ?? [],
      remote.assistantMessages ?? [],
      (m) => m.id
    ).slice(-50),
    deletedGoogleEvents: mergeByKeyLatest(
      local.deletedGoogleEvents ?? [],
      remote.deletedGoogleEvents ?? [],
      (d) => d.googleEventId || d.flowStateId || d.deletedAt
    ).slice(-100),
    settings: local.settings,
  };
}
