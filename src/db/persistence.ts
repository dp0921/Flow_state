import { DEFAULT_CATEGORY_COLORS } from "@/config/app";
import {
  createExtendedSampleModules,
  createSampleData,
  ExtendedSampleModules,
} from "@/config/sampleData";
import { db } from "@/db/database";
import { PlannerDataPayload, Snapshot } from "@/types/planner";

const MAX_SNAPSHOTS = 10;
const EXTRA_MODULES_KEY = "extra_modules_v1";
const V2_SEEDED_KEY = "v2_seeded";
export const SYNC_CHANNEL_NAME = "flow_state_tab_sync";

function summarizePayload(data: PlannerDataPayload): string {
  const activeHabits = data.habits.filter((h) => !h.archived).length;
  return `${data.tasks.length} tasks · ${activeHabits} habits`;
}

function extractExtendedModules(data: PlannerDataPayload): ExtendedSampleModules {
  return {
    scheduleBlocks: data.scheduleBlocks ?? [],
    groceries: data.groceries ?? [],
    mealPlans: data.mealPlans ?? [],
    routines: data.routines ?? [],
    supplements: data.supplements ?? [],
    workouts: data.workouts ?? [],
    notes: data.notes ?? [],
    bills: data.bills ?? [],
    assistantMessages: data.assistantMessages ?? [],
  };
}

/**
 * Request persistent browser storage quota protection if supported.
 */
export async function requestPersistentStorage(): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return;
  try {
    const already = await navigator.storage.persisted();
    if (!already) {
      await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported persistence prompts
  }
}

export function broadcastPlannerSync(): void {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: "dexie-updated", at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore broadcast failures
  }
}

/**
 * Atomically write the full planner state into Dexie tables.
 */
export async function savePayloadToDexie(data: PlannerDataPayload): Promise<void> {
  const extraJson = JSON.stringify(extractExtendedModules(data));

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
        db.meta.put({ key: V2_SEEDED_KEY, value: "true" }),
        db.meta.put({ key: EXTRA_MODULES_KEY, value: extraJson }),
      ]);
    }
  );

  broadcastPlannerSync();
}

/**
 * Load planner state from Dexie. Seeds sample data on very first launch.
 */
export async function loadOrSeedDexie(): Promise<{
  payload: PlannerDataPayload;
  snapshots: Snapshot[];
}> {
  void requestPersistentStorage();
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
    extraRec,
    v2SeededRec,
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
    db.meta.get(EXTRA_MODULES_KEY),
    db.meta.get(V2_SEEDED_KEY),
    listSnapshots(),
  ]);

  let extended: Partial<ExtendedSampleModules> = {};
  if (extraRec?.value) {
    try {
      extended = JSON.parse(extraRec.value) as Partial<ExtendedSampleModules>;
    } catch {
      extended = {};
    }
  } else if (!v2SeededRec) {
    const hasExistingData = habits.length > 0 || tasks.length > 0 || goals.length > 0;
    if (hasExistingData) {
      extended = createExtendedSampleModules();
      await db.meta.put({
        key: EXTRA_MODULES_KEY,
        value: JSON.stringify(extended),
      });
    }
    await db.meta.put({ key: V2_SEEDED_KEY, value: "true" });
  }

  const fallbackSettings = createSampleData().settings;
  const mergedSettings: PlannerDataPayload["settings"] = settingsRec?.data
    ? {
        ...fallbackSettings,
        ...settingsRec.data,
        categoryColors: {
          ...DEFAULT_CATEGORY_COLORS,
          ...(settingsRec.data.categoryColors ?? {}),
        },
      }
    : fallbackSettings;

  return {
    payload: {
      version: 2,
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
      settings: mergedSettings,
      scheduleBlocks: extended.scheduleBlocks ?? [],
      groceries: extended.groceries ?? [],
      mealPlans: extended.mealPlans ?? [],
      routines: extended.routines ?? [],
      supplements: extended.supplements ?? [],
      workouts: extended.workouts ?? [],
      notes: extended.notes ?? [],
      bills: extended.bills ?? [],
      assistantMessages: extended.assistantMessages ?? [],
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
