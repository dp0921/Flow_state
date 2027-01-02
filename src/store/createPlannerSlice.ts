import { DEFAULT_DATE_ISO } from "@/config/app";
import { createEmptyData, createSampleData } from "@/config/sampleData";
import {
  AssistantMessage,
  Book,
  DeletedGoogleEventTombstone,
  Goal,
  GroceryItem,
  Habit,
  MealPlanDay,
  MoodLevel,
  NoteEntry,
  PlannerDataPayload,
  Project,
  RecurringBill,
  RoutineStep,
  ScheduleBlock,
  Snapshot,
  SupplementItem,
  Task,
  Transaction,
  UserSettings,
  VisionItem,
  WellnessDay,
  WorkoutEntry,
} from "@/types/planner";

export interface PlannerStoreState extends PlannerDataPayload {
  hydrated: boolean;
  saveState: "saved" | "saving";
  selectedDate: string;
  snapshots: Snapshot[];

  setSelectedDate: (date: string) => void;
  toggleHabitForDate: (habitId: string, date: string) => void;
  addHabit: (input: Pick<Habit, "title" | "targetLabel" | "colorToken">) => void;
  updateHabit: (
    id: string,
    patch: Partial<Pick<Habit, "title" | "targetLabel" | "colorToken" | "archived">>
  ) => void;

  addTask: (input: Omit<Task, "id">) => void;
  toggleTask: (id: string) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  addGoal: (input: Omit<Goal, "id">) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  addGoalMilestone: (goalId: string, title: string) => void;
  deleteGoalMilestone: (goalId: string, milestoneId: string) => void;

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

  addProject: (input: Omit<Project, "id">) => string;
  updateProject: (id: string, patch: Partial<Omit<Project, "id">>) => void;
  deleteProject: (id: string) => void;
  addProjectMilestone: (
    projectId: string,
    title: string,
    targetDate?: string
  ) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  deleteProjectMilestone: (projectId: string, milestoneId: string) => void;

  // Extended interactive modules from PDF blueprint
  addScheduleBlock: (input: Omit<ScheduleBlock, "id">) => void;
  updateScheduleBlock: (
    id: string,
    patch: Partial<Omit<ScheduleBlock, "id">>
  ) => void;
  toggleScheduleBlock: (id: string) => void;
  deleteScheduleBlock: (id: string) => void;

  addGrocery: (input: Omit<GroceryItem, "id">) => void;
  toggleGrocery: (id: string) => void;
  deleteGrocery: (id: string) => void;
  clearCheckedGroceries: () => void;

  upsertMealPlanDay: (
    date: string,
    patch: Partial<Omit<MealPlanDay, "date">>
  ) => void;

  addRoutineStep: (input: Pick<RoutineStep, "period" | "title" | "time">) => void;
  toggleRoutineStepForDate: (id: string, date: string) => void;
  deleteRoutineStep: (id: string) => void;

  addSupplement: (input: Pick<SupplementItem, "name" | "dosage" | "time">) => void;
  toggleSupplementForDate: (id: string, date: string) => void;
  deleteSupplement: (id: string) => void;

  addWorkout: (input: Omit<WorkoutEntry, "id">) => void;
  toggleWorkout: (id: string) => void;
  deleteWorkout: (id: string) => void;

  addNote: (title?: string, body?: string) => string;
  updateNote: (id: string, patch: Partial<Pick<NoteEntry, "title" | "body">>) => void;
  deleteNote: (id: string) => void;

  addBill: (input: Pick<RecurringBill, "title" | "amount" | "dueDay">) => void;
  toggleBillForMonth: (id: string, monthPrefix: string) => void;
  deleteBill: (id: string) => void;

  appendAssistantMessage: (
    role: AssistantMessage["role"],
    text: string
  ) => void;
  clearAssistantMessages: () => void;

  updateSettings: (patch: Partial<UserSettings>) => void;
  applyGoogleSyncResult: (patch: {
    tasks: Task[];
    scheduleBlocks: ScheduleBlock[];
    deletedGoogleEvents: DeletedGoogleEventTombstone[];
  }) => void;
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
    scheduleBlocks: s.scheduleBlocks ?? [],
    groceries: s.groceries ?? [],
    mealPlans: s.mealPlans ?? [],
    routines: s.routines ?? [],
    supplements: s.supplements ?? [],
    workouts: s.workouts ?? [],
    notes: s.notes ?? [],
    bills: s.bills ?? [],
    assistantMessages: s.assistantMessages ?? [],
    deletedGoogleEvents: s.deletedGoogleEvents ?? [],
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

function computeProgressFromMilestones(
  milestones: Goal["milestones"],
  fallback: number
): number {
  if (!milestones || milestones.length === 0) return fallback;
  const done = milestones.filter((m) => m.completed).length;
  return Math.round((done / milestones.length) * 100);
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
    set((state) => updater(state));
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
        tasks: [
          ...s.tasks,
          {
            ...input,
            id: makeId("task"),
            updatedAt: input.updatedAt ?? new Date().toISOString(),
          },
        ],
      })),

    toggleTask: (id) =>
      commit((s) => {
        const now = new Date().toISOString();
        return {
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, completed: !t.completed, updatedAt: now } : t
          ),
        };
      }),

    updateTask: (id, patch) =>
      commit((s) => {
        const now = new Date().toISOString();
        return {
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: now } : t
          ),
        };
      }),

    deleteTask: (id) =>
      commit((s) => {
        const target = s.tasks.find((t) => t.id === id);
        const tombstones = [...(s.deletedGoogleEvents ?? [])];
        if (target) {
          tombstones.push({
            flowStateId: `task:${target.id}`,
            googleEventId: target.googleEventId,
            calendarId: target.googleCalendarId,
            deletedAt: new Date().toISOString(),
          });
        }
        return {
          tasks: s.tasks.filter((t) => t.id !== id),
          deletedGoogleEvents: tombstones.slice(-100),
        };
      }),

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

    toggleGoalMilestone: (goalId, milestoneId) =>
      commit((s) => ({
        goals: s.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMilestones = (g.milestones ?? []).map((m) =>
            m.id === milestoneId ? { ...m, completed: !m.completed } : m
          );
          return {
            ...g,
            milestones: nextMilestones,
            progress: computeProgressFromMilestones(nextMilestones, g.progress),
          };
        }),
      })),

    addGoalMilestone: (goalId, title) =>
      commit((s) => ({
        goals: s.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMilestones = [
            ...(g.milestones ?? []),
            { id: makeId("gm"), title, completed: false },
          ];
          return {
            ...g,
            milestones: nextMilestones,
            progress: computeProgressFromMilestones(nextMilestones, g.progress),
          };
        }),
      })),

    deleteGoalMilestone: (goalId, milestoneId) =>
      commit((s) => ({
        goals: s.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMilestones = (g.milestones ?? []).filter(
            (m) => m.id !== milestoneId
          );
          return {
            ...g,
            milestones: nextMilestones,
            progress: computeProgressFromMilestones(nextMilestones, g.progress),
          };
        }),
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
        transactions: [{ ...input, id: makeId("tx") }, ...s.transactions],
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

    addProject: (input) => {
      const id = makeId("proj");
      commit((s) => ({
        projects: [...s.projects, { ...input, id }],
      }));
      return id;
    },

    updateProject: (id, patch) =>
      commit((s) => ({
        projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      })),

    deleteProject: (id) =>
      commit((s) => ({
        projects: s.projects.filter((p) => p.id !== id),
        tasks: s.tasks.filter((t) => t.projectId !== id),
      })),

    addProjectMilestone: (projectId, title, targetDate) =>
      commit((s) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) return {};
        const msId = makeId("ms");
        const taskId = makeId("task");
        const taskDate =
          targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate.trim())
            ? targetDate.trim()
            : s.selectedDate;
        return {
          tasks: [
            ...s.tasks,
            {
              id: taskId,
              title: cleanTitle,
              date: taskDate,
              time: "10:00",
              completed: false,
              projectId,
              category: "work",
              priority: 2,
            },
          ],
          projects: s.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  milestones: [
                    ...p.milestones,
                    {
                      id: msId,
                      title: cleanTitle,
                      completed: false,
                      linkedTaskId: taskId,
                      targetDate: targetDate?.trim() || undefined,
                    },
                  ],
                }
              : p
          ),
        };
      }),

    toggleProjectMilestone: (projectId, milestoneId) =>
      commit((s) => {
        const proj = s.projects.find((p) => p.id === projectId);
        const targetMs = proj?.milestones.find((m) => m.id === milestoneId);
        const linkedTask = targetMs?.linkedTaskId
          ? s.tasks.find((t) => t.id === targetMs.linkedTaskId)
          : undefined;
        const nextCompleted = linkedTask
          ? !linkedTask.completed
          : !(targetMs?.completed ?? false);

        return {
          projects: s.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  milestones: p.milestones.map((m) =>
                    m.id === milestoneId
                      ? { ...m, completed: nextCompleted }
                      : m
                  ),
                }
              : p
          ),
          tasks: targetMs?.linkedTaskId
            ? s.tasks.map((t) =>
                t.id === targetMs.linkedTaskId
                  ? { ...t, completed: nextCompleted }
                  : t
              )
            : s.tasks,
        };
      }),

    deleteProjectMilestone: (projectId, milestoneId) =>
      commit((s) => {
        const proj = s.projects.find((p) => p.id === projectId);
        const targetMs = proj?.milestones.find((m) => m.id === milestoneId);
        return {
          projects: s.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  milestones: p.milestones.filter((m) => m.id !== milestoneId),
                }
              : p
          ),
          tasks: targetMs?.linkedTaskId
            ? s.tasks.filter((t) => t.id !== targetMs.linkedTaskId)
            : s.tasks,
        };
      }),

    addScheduleBlock: (input) =>
      commit((s) => ({
        scheduleBlocks: [
          ...(s.scheduleBlocks ?? []),
          {
            ...input,
            id: makeId("sb"),
            updatedAt: input.updatedAt ?? new Date().toISOString(),
          },
        ].sort((a, b) => a.time.localeCompare(b.time)),
      })),

    updateScheduleBlock: (id, patch) =>
      commit((s) => {
        const now = new Date().toISOString();
        return {
          scheduleBlocks: (s.scheduleBlocks ?? [])
            .map((b) => (b.id === id ? { ...b, ...patch, updatedAt: now } : b))
            .sort((a, b) => a.time.localeCompare(b.time)),
        };
      }),

    toggleScheduleBlock: (id) =>
      commit((s) => {
        const now = new Date().toISOString();
        return {
          scheduleBlocks: (s.scheduleBlocks ?? []).map((b) =>
            b.id === id
              ? { ...b, completed: !b.completed, updatedAt: now }
              : b
          ),
        };
      }),

    deleteScheduleBlock: (id) =>
      commit((s) => {
        const target = (s.scheduleBlocks ?? []).find((b) => b.id === id);
        const tombstones = [...(s.deletedGoogleEvents ?? [])];
        if (target) {
          tombstones.push({
            flowStateId: `block:${target.id}`,
            googleEventId: target.googleEventId,
            calendarId: target.googleCalendarId,
            deletedAt: new Date().toISOString(),
          });
        }
        return {
          scheduleBlocks: (s.scheduleBlocks ?? []).filter((b) => b.id !== id),
          deletedGoogleEvents: tombstones.slice(-100),
        };
      }),

    addGrocery: (input) =>
      commit((s) => ({
        groceries: [{ ...input, id: makeId("gr") }, ...(s.groceries ?? [])],
      })),

    toggleGrocery: (id) =>
      commit((s) => ({
        groceries: (s.groceries ?? []).map((g) =>
          g.id === id ? { ...g, done: !g.done } : g
        ),
      })),

    deleteGrocery: (id) =>
      commit((s) => ({
        groceries: (s.groceries ?? []).filter((g) => g.id !== id),
      })),

    clearCheckedGroceries: () =>
      commit((s) => ({
        groceries: (s.groceries ?? []).filter((g) => !g.done),
      })),

    upsertMealPlanDay: (date, patch) =>
      commit((s) => {
        const list = s.mealPlans ?? [];
        const existing = list.find((m) => m.date === date) ?? {
          date,
          breakfast: "",
          lunch: "",
          dinner: "",
          snack: "",
        };
        const updated: MealPlanDay = { ...existing, ...patch };
        return {
          mealPlans: [...list.filter((m) => m.date !== date), updated],
        };
      }),

    addRoutineStep: (input) =>
      commit((s) => ({
        routines: [
          ...(s.routines ?? []),
          { ...input, id: makeId("rt"), completedDates: [] },
        ].sort((a, b) => a.time.localeCompare(b.time)),
      })),

    toggleRoutineStepForDate: (id, date) =>
      commit((s) => ({
        routines: (s.routines ?? []).map((r) => {
          if (r.id !== id) return r;
          const exists = r.completedDates.includes(date);
          return {
            ...r,
            completedDates: exists
              ? r.completedDates.filter((d) => d !== date)
              : [...r.completedDates, date],
          };
        }),
      })),

    deleteRoutineStep: (id) =>
      commit((s) => ({
        routines: (s.routines ?? []).filter((r) => r.id !== id),
      })),

    addSupplement: (input) =>
      commit((s) => ({
        supplements: [
          ...(s.supplements ?? []),
          { ...input, id: makeId("sup"), takenDates: [] },
        ].sort((a, b) => a.time.localeCompare(b.time)),
      })),

    toggleSupplementForDate: (id, date) =>
      commit((s) => ({
        supplements: (s.supplements ?? []).map((sup) => {
          if (sup.id !== id) return sup;
          const exists = sup.takenDates.includes(date);
          return {
            ...sup,
            takenDates: exists
              ? sup.takenDates.filter((d) => d !== date)
              : [...sup.takenDates, date],
          };
        }),
      })),

    deleteSupplement: (id) =>
      commit((s) => ({
        supplements: (s.supplements ?? []).filter((sup) => sup.id !== id),
      })),

    addWorkout: (input) =>
      commit((s) => ({
        workouts: [{ ...input, id: makeId("wk") }, ...(s.workouts ?? [])],
      })),

    toggleWorkout: (id) =>
      commit((s) => ({
        workouts: (s.workouts ?? []).map((w) =>
          w.id === id ? { ...w, completed: !w.completed } : w
        ),
      })),

    deleteWorkout: (id) =>
      commit((s) => ({
        workouts: (s.workouts ?? []).filter((w) => w.id !== id),
      })),

    addNote: (title = "Untitled note", body = "") => {
      const id = makeId("note");
      commit((s) => ({
        notes: [
          {
            id,
            title,
            body,
            updatedAt: new Date().toISOString(),
          },
          ...(s.notes ?? []),
        ],
      }));
      return id;
    },

    updateNote: (id, patch) =>
      commit((s) => ({
        notes: (s.notes ?? []).map((n) =>
          n.id === id
            ? { ...n, ...patch, updatedAt: new Date().toISOString() }
            : n
        ),
      })),

    deleteNote: (id) =>
      commit((s) => ({
        notes: (s.notes ?? []).filter((n) => n.id !== id),
      })),

    addBill: (input) =>
      commit((s) => ({
        bills: [
          ...(s.bills ?? []),
          { ...input, id: makeId("bill"), paidMonths: [] },
        ],
      })),

    toggleBillForMonth: (id, monthPrefix) =>
      commit((s) => {
        const bill = (s.bills ?? []).find((b) => b.id === id);
        if (!bill) return {};
        const exists = bill.paidMonths.includes(monthPrefix);
        const autoTxId = `bill-tx-${id}-${monthPrefix}`;
        const dayStr = String(Math.max(1, Math.min(28, bill.dueDay))).padStart(
          2,
          "0"
        );

        return {
          bills: (s.bills ?? []).map((b) => {
            if (b.id !== id) return b;
            return {
              ...b,
              paidMonths: exists
                ? b.paidMonths.filter((m) => m !== monthPrefix)
                : [...b.paidMonths, monthPrefix],
            };
          }),
          transactions: exists
            ? s.transactions.filter((t) => t.id !== autoTxId)
            : s.transactions.some((t) => t.id === autoTxId)
            ? s.transactions
            : [
                {
                  id: autoTxId,
                  title: `${bill.title} (Recurring bill)`,
                  date: `${monthPrefix}-${dayStr}`,
                  type: "expense",
                  category: "Bills",
                  amount: bill.amount,
                },
                ...s.transactions,
              ],
        };
      }),

    deleteBill: (id) =>
      commit((s) => ({
        bills: (s.bills ?? []).filter((b) => b.id !== id),
      })),

    appendAssistantMessage: (role, text) =>
      commit((s) => ({
        assistantMessages: [
          ...(s.assistantMessages ?? []).slice(-49),
          {
            id: makeId("asst"),
            role,
            text,
            timestamp: new Date().toISOString(),
          },
        ],
      })),

    clearAssistantMessages: () =>
      commit(() => ({
        assistantMessages: [
          {
            id: makeId("asst"),
            role: "assistant",
            text: "Conversation cleared. Ready for your next command!",
            timestamp: new Date().toISOString(),
          },
        ],
      })),

    updateSettings: (patch) =>
      commit((s) => ({
        settings: { ...s.settings, ...patch },
      })),

    applyGoogleSyncResult: (patch) =>
      commit(() => ({
        tasks: patch.tasks,
        scheduleBlocks: patch.scheduleBlocks,
        deletedGoogleEvents: patch.deletedGoogleEvents,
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
