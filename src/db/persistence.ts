import { createSampleData } from "@/config/sampleData";
import { db } from "@/db/database";
import { PlannerDataPayload, Snapshot } from "@/types/planner";

const MAX_SNAPSHOTS = 10;

function summarizePayload(data: PlannerDataPayload): string {
  const activeHabits = data.habits.filter((h) => !h.archived).length;
  return `${data.tasks.length} tasks · ${activeHabits} habits`;
}

/**
 * Atomically write the full planner state into Dexie tables.
 */
export async function savePayloadToDexie(data: PlannerDataPayload): Promise<void> {
  await db.transaction(
    "rw",
    [
      db.habits,
      db.habitLogs,
      db.tasks,
      db.goals,
      db.visionBoard,
      db.wellnessDays,
      db.journalEntries,
      db.books,
      db.transactions,
      db.projects,
      db.settings,
      db.meta,
    ],
    async () => {
      await Promise.all([
        db.habits.clear(),
        db.habitLogs.clear(),
        db.tasks.clear(),
        db.goals.clear(),
        db.visionBoard.clear(),
        db.wellnessDays.clear(),
        db.journalEntries.clear(),
        db.books.clear(),
        db.transactions.clear(),
        db.projects.clear(),
      ]);

      await Promise.all([
        db.habits.bulkPut(data.habits),
        db.habitLogs.bulkPut(data.habitLogs),
        db.tasks.bulkPut(data.tasks),
        db.goals.bulkPut(data.goals),
        db.visionBoard.bulkPut(data.visionBoard),
        db.wellnessDays.bulkPut(data.wellnessDays),
        db.journalEntries.bulkPut(data.journalEntries),
        db.books.bulkPut(data.books),
        db.transactions.bulkPut(data.transactions),
        db.projects.bulkPut(data.projects),
        db.settings.put({ id: "primary", data: data.settings }),
        db.meta.put({ key: "initialized", value: "true" }),
      ]);
    }
  );
}

/**
 * Load planner state from Dexie. Seeds sample data on very first launch.
 */
export async function loadOrSeedDexie(): Promise<{
  payload: PlannerDataPayload;
  snapshots: Snapshot[];
}> {
  const initMeta = await db.meta.get("initialized");

  if (!initMeta) {
    const sample = createSampleData();
    await savePayloadToDexie(sample);
    await appendSnapshot(sample);
    const snapshots = await listSnapshots();
    return { payload: sample, snapshots };
  }

  const [
    habits,
    habitLogs,
    tasks,
    goals,
    visionBoard,
    wellnessDays,
    journalEntries,
    books,
    transactions,
    projects,
    settingsRec,
    snapshots,
  ] = await Promise.all([
    db.habits.toArray(),
    db.habitLogs.toArray(),
    db.tasks.toArray(),
    db.goals.toArray(),
    db.visionBoard.toArray(),
    db.wellnessDays.toArray(),
    db.journalEntries.toArray(),
    db.books.toArray(),
    db.transactions.toArray(),
    db.projects.toArray(),
    db.settings.get("primary"),
    listSnapshots(),
  ]);

  const fallback = createSampleData().settings;
  return {
    payload: {
      version: 1,
      habits: habits.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      habitLogs,
      tasks,
      goals,
      visionBoard,
      wellnessDays,
      journalEntries,
      books,
      transactions,
      projects,
      settings: settingsRec?.data ?? fallback,
    },
    snapshots,
  };
}

export async function listSnapshots(): Promise<Snapshot[]> {
  const all = await db.snapshots.orderBy("createdAt").reverse().toArray();
  return all;
}

/**
 * Create a snapshot and prune oldest snapshots beyond MAX_SNAPSHOTS (10).
 */
export async function appendSnapshot(data: PlannerDataPayload): Promise<Snapshot[]> {
  const snap: Snapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    summary: summarizePayload(data),
    payload: JSON.stringify(data),
  };

  await db.transaction("rw", db.snapshots, async () => {
    await db.snapshots.put(snap);
    const all = await db.snapshots.orderBy("createdAt").reverse().toArray();
    if (all.length > MAX_SNAPSHOTS) {
      const toDelete = all.slice(MAX_SNAPSHOTS).map((s) => s.id);
      await db.snapshots.bulkDelete(toDelete);
    }
  });

  return listSnapshots();
}
