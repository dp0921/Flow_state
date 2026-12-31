import { create } from "zustand";
import { DEFAULT_DATE_ISO } from "@/config/app";
import { createSampleData } from "@/config/sampleData";
import {
  createPlannerSlice,
  PlannerStoreState,
} from "@/store/createPlannerSlice";

export interface DemoPlannerStore extends PlannerStoreState {
  resetDemo: () => void;
}

/**
 * Completely isolated in-memory Zustand store for "Play demo" and landing mockups.
 * Never writes to Dexie / IndexedDB.
 */
export const useDemoStore = create<DemoPlannerStore>((set, get) => ({
  ...createPlannerSlice(
    set,
    get,
    () => {
      // No-op: demo changes stay strictly in memory
    },
    true
  ),
  resetDemo: () => {
    const sample = createSampleData();
    set({
      ...sample,
      hydrated: true,
      saveState: "saved",
      selectedDate: DEFAULT_DATE_ISO,
    });
  },
}));
