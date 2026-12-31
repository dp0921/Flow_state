import { create } from "zustand";
import {
  appendSnapshot,
  loadOrSeedDexie,
  savePayloadToDexie,
  SYNC_CHANNEL_NAME,
} from "@/db/persistence";
import { validateBackupJSON } from "@/db/backupSchema";
import {
  createPlannerSlice,
  extractPayload,
  PlannerStoreState,
} from "@/store/createPlannerSlice";
import { PlannerDataPayload } from "@/types/planner";

export interface RealPlannerStore extends PlannerStoreState {
  hydrate: () => Promise<void>;
  createSnapshotNow: () => Promise<void>;
  restoreSnapshot: (snapshotId: string) => Promise<boolean>;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastAutoSnapAt = 0;
let tabSyncBound = false;
const AUTO_SNAPSHOT_INTERVAL_MS = 45_000;

export const usePlannerStore = create<RealPlannerStore>((set, get) => {
  const schedulePersist = (payload: PlannerDataPayload) => {
    if (typeof window === "undefined") return;
    set({ saveState: "saving" });

    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await savePayloadToDexie(payload);
        const now = Date.now();
        if (now - lastAutoSnapAt > AUTO_SNAPSHOT_INTERVAL_MS) {
          lastAutoSnapAt = now;
          const snaps = await appendSnapshot(payload);
          set({ snapshots: snaps, saveState: "saved" });
        } else {
          set({ saveState: "saved" });
        }
      } catch {
        set({ saveState: "saved" });
      }
    }, 320);
  };

  return {
    ...createPlannerSlice(set, get, schedulePersist, false),

    hydrate: async () => {
      if (get().hydrated) return;
      const { payload, snapshots } = await loadOrSeedDexie();
      lastAutoSnapAt = Date.now();
      set({
        ...payload,
        snapshots,
        hydrated: true,
        saveState: "saved",
      });

      if (
        !tabSyncBound &&
        typeof window !== "undefined" &&
        "BroadcastChannel" in window
      ) {
        tabSyncBound = true;
        try {
          const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
          channel.onmessage = async (event) => {
            if (event.data?.type === "dexie-updated") {
              const latest = await loadOrSeedDexie();
              set({
                ...latest.payload,
                snapshots: latest.snapshots,
                saveState: "saved",
              });
            }
          };
        } catch {
          // Ignore BroadcastChannel errors on restricted browsers
        }
      }
    },

    createSnapshotNow: async () => {
      const payload = extractPayload(get());
      await savePayloadToDexie(payload);
      const snapshots = await appendSnapshot(payload);
      lastAutoSnapAt = Date.now();
      set({ snapshots, saveState: "saved" });
    },

    restoreSnapshot: async (snapshotId: string) => {
      const target = get().snapshots.find((s) => s.id === snapshotId);
      if (!target) return false;
      const validation = validateBackupJSON(target.payload, { maxBytes: null });
      if (!validation.valid || !validation.data) return false;

      set({ saveState: "saving" });
      await savePayloadToDexie(validation.data);
      set({
        ...validation.data,
        saveState: "saved",
      });
      return true;
    },
  };
});
