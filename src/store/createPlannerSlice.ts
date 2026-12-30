import { DEFAULT_DATE_ISO } from "@/config/app";
import { createEmptyData, createSampleData } from "@/config/sampleData";
import {
  Book,
  Goal,
  Habit,
  MoodLevel,
  PlannerDataPayload,
  Project,
  Snapshot,
  Task,
  Transaction,
  UserSettings,
  VisionItem,
  WellnessDay,
} from "@/types/planner";

export interface PlannerStoreState extends PlannerDataPayload {
  hydrated: boolean;
  saveState: "saved" | "saving";
  selectedDate: string;
  snapshots: Snapshot[];

  setSelectedDate: (date: string) => void;
  toggleHabitForDate: (habitId: string, date: string) => void;
  addHabit: (input: Pick<Habit, "title" | "targetLabel" | "colorToken">) => void;
  updateHabit: (id: string, patch: Partial<Pick<Habit, "title" | "targetLabel" | "colorToken" | "archived">>) => void;

  addTask: (input: Omit<Task, "id">) => void;
  toggleTask: (id: string) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  addGoal: (input: Omit<Goal, "id">) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;

  addVisionItem: (input: Omit<VisionItem, "id">) => void;
  updateVisionItem: (id: string, patch: Partial<VisionItem>) => void;
  deleteVisionItem: (id: string) => void;

  setWaterGlasses: (date: string, glasses: number) => void;
  setSleepHours: (date: string, hours: number) => void;
  setMood: (date: string, mood: MoodLevel) => void;
  setEnergyPercent: (date: string, energyPercent: number) => void;

  saveJournalEntry: (date: string, mindText: string, gratitudeItems: string) => void;

  addBook: (input: Pick<Book, "title" | "spineColor" | "heightPx" | "progressPercent">) => void;
  updateBookProgress: (id: string, progressPercent: number, title?: string) => void;
  deleteBook: (id: string) => void;

  addTransaction: (input: Omit<Transaction, "id">) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  addProject: (input: Omit<Project, "id">) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;

  updateSettings: (patch: Partial<UserSettings>) => void;
  replaceAllData: (payload: PlannerDataPayload) => void;
  clearSampleData: () => void;
  restoreSampleData: () => void;
}

export function extractPayload(s: PlannerStoreState): PlannerDataPayload {
  return {
    version: s.version,
    habits: s.habits,
    habitLogs: s.habitLogs,
    tasks: s.tasks,
    goals: s.goals,
    visionBoard: s.visionBoard,
    wellnessDays: s.wellnessDays,
    journalEntries: s.journalEntries,
    books: s.books,
    transactions: s.transactions,
    projects: s.projects,
    settings: s.settings,
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function upsertWellness(
  days: WellnessDay[],
  date: string,
  updater: (prev: WellnessDay) => WellnessDay
): WellnessDay[] {
  const existing = days.find((d) => d.date === date) ?? {
    date,
    waterGlasses: 0,
    sleepHours: 7.5,
    energyPercent: 75,
  };
  const updated = updater(existing);
  const rest = days.filter((d) => d.date !== date);
  return [...rest, updated];
}

export function createPlannerSlice(
  set: (
    partial:
      | Partial<PlannerStoreState>
      | ((state: PlannerStoreState) => Partial<PlannerStoreState>)
  ) => void,
  get: () => PlannerStoreState,
  onMutate: (nextPayload: PlannerDataPayload) => void,
  initialHydrated: boolean
): PlannerStoreState {
  const seed = createSampleData();

  const commit = (
    updater: (state: PlannerStoreState) => Partial<PlannerStoreState>
  ) => {
    set((state) => {
      const patch = updater(state);
      return patch;
    });
    onMutate(extractPayload(get()));
  };

  return {
    ...seed,
    hydrated: initialHydrated,
    saveState: "saved",
    selectedDate: DEFAULT_DATE_ISO,
    snapshots: [],

    setSelectedDate: (selectedDate) => set({ selectedDate }),

    toggleHabitForDate: (habitId, date) =>
      commit((s) => {
        const existing = s.habitLogs.find((l) => l.date === date);
        const currentIds = existing?.completedHabitIds ?? [];
        const exists = currentIds.includes(habitId);
        const nextIds = exists
          ? currentIds.filter((id) => id !== habitId)
          : [...currentIds, habitId];
        const rest = s.habitLogs.filter((l) => l.date !== date);
        return {
          habitLogs: [...rest, { date, completedHabitIds: nextIds }],
        };
      }),

    addHabit: (input) =>
      commit((s) => ({
        habits: [
          ...s.habits,
          {
            id: makeId("habit"),
            title: input.title,
            targetLabel: input.targetLabel,
            colorToken: input.colorToken,
            flowerVariant: (s.habits.length % 6) + 1,
            archived: false,
            createdAt: new Date().toISOString(),
          },
        ],
      })),

    updateHabit: (id, patch) =>
      commit((s) => ({
        habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      })),

    addTask: (input) =>
      commit((s) => ({
        tasks: [...s.tasks, { ...input, id: makeId("task") }],
      })),

    toggleTask: (id) =>
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === id ? { ...t, completed: !t.completed } : t
        ),
      })),

    updateTask: (id, patch) =>
      commit((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      })),

    deleteTask: (id) =>
      commit((s) => ({
        tasks: s.tasks.filter((t) => t.id !== id),
      })),

    addGoal: (input) =>
      commit((s) => ({
        goals: [...s.goals, { ...input, id: makeId("goal") }],
      })),

    updateGoal: (id, patch) =>
      commit((s) => ({
        goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      })),

    deleteGoal: (id) =>
      commit((s) => ({
        goals: s.goals.filter((g) => g.id !== id),
      })),

    addVisionItem: (input) =>
      commit((s) => ({
        visionBoard: [...s.visionBoard, { ...input, id: makeId("vis") }],
      })),

    updateVisionItem: (id, patch) =>
      commit((s) => ({
        visionBoard: s.visionBoard.map((v) =>
          v.id === id ? { ...v, ...patch } : v
        ),
      })),

    deleteVisionItem: (id) =>
      commit((s) => ({
        visionBoard: s.visionBoard.filter((v) => v.id !== id),
      })),

    setWaterGlasses: (date, glasses) =>
      commit((s) => ({
        wellnessDays: upsertWellness(s.wellnessDays, date, (prev) => ({
          ...prev,
          waterGlasses: Math.max(0, Math.min(20, glasses)),
        })),
      })),

    setSleepHours: (date, hours) =>
      commit((s) => ({
        wellnessDays: upsertWellness(s.wellnessDays, date, (prev) => ({
          ...prev,
          sleepHours: Math.max(0, Math.min(16, Math.round(hours * 2) / 2)),
        })),
      })),

    setMood: (date, mood) =>
      commit((s) => ({
        wellnessDays: upsertWellness(s.wellnessDays, date, (prev) => ({
          ...prev,
          mood,
        })),
      })),

    setEnergyPercent: (date, energyPercent) =>
      commit((s) => ({
        wellnessDays: upsertWellness(s.wellnessDays, date, (prev) => ({
          ...prev,
          energyPercent: Math.max(0, Math.min(100, Math.round(energyPercent))),
        })),
      })),

    saveJournalEntry: (date, mindText, gratitudeItems) =>
      commit((s) => {
        const rest = s.journalEntries.filter((e) => e.date !== date);
        return {
          journalEntries: [
            {
              date,
              mindText,
              gratitudeItems,
              updatedAt: new Date().toISOString(),
            },
            ...rest,
          ],
        };
      }),

    addBook: (input) =>
      commit((s) => ({
        books: [
          ...s.books,
          {
            ...input,
            id: makeId("book"),
            updatedAt: new Date().toISOString(),
          },
        ],
      })),

    updateBookProgress: (id, progressPercent, title) =>
      commit((s) => ({
        books: s.books.map((b) =>
          b.id === id
            ? {
                ...b,
                progressPercent: Math.max(0, Math.min(100, progressPercent)),
                ...(title !== undefined ? { title } : {}),
                updatedAt: new Date().toISOString(),
              }
            : b
        ),
      })),

    deleteBook: (id) =>
      commit((s) => ({
        books: s.books.filter((b) => b.id !== id),
      })),

    addTransaction: (input) =>
      commit((s) => ({
        transactions: [
          { ...input, id: makeId("tx") },
          ...s.transactions,
        ],
      })),

    updateTransaction: (id, patch) =>
      commit((s) => ({
        transactions: s.transactions.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      })),

    deleteTransaction: (id) =>
      commit((s) => ({
        transactions: s.transactions.filter((t) => t.id !== id),
      })),

    addProject: (input) =>
      commit((s) => ({
        projects: [...s.projects, { ...input, id: makeId("proj") }],
      })),

    toggleProjectMilestone: (projectId, milestoneId) =>
      commit((s) => ({
        projects: s.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                milestones: p.milestones.map((m) =>
                  m.id === milestoneId ? { ...m, completed: !m.completed } : m
                ),
              }
            : p
        ),
      })),

    updateSettings: (patch) =>
      commit((s) => ({
        settings: { ...s.settings, ...patch },
      })),

    replaceAllData: (payload) => commit(() => ({ ...payload })),

    clearSampleData: () =>
      commit((s) => ({
        ...createEmptyData(s.settings),
      })),

    restoreSampleData: () =>
      commit(() => ({
        ...createSampleData(),
      })),
  };
}
