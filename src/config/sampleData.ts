import {
  CURRENT_YEAR,
  DEFAULT_CATEGORY_COLORS,
  DEFAULT_DATE_ISO,
} from "@/config/app";
import { shiftDateKey } from "@/lib/date";
import {
  AssistantMessage,
  DailyHabitLog,
  GroceryItem,
  MealPlanDay,
  NoteEntry,
  PlannerDataPayload,
  RecurringBill,
  RoutineStep,
  ScheduleBlock,
  SupplementItem,
  WorkoutEntry,
} from "@/types/planner";

/** Build realistic historical habit logs prior to DEFAULT_DATE_ISO for the 84-day heatmap. */
function buildSampleHabitLogs(): DailyHabitLog[] {
  const logs: DailyHabitLog[] = [
    {
      date: DEFAULT_DATE_ISO,
      completedHabitIds: ["habit-read", "habit-move"],
    },
  ];

  const allIds = [
    "habit-read",
    "habit-move",
    "habit-meditate",
    "habit-walk",
    "habit-journal",
    "habit-sleep",
  ];

  for (let offset = 1; offset <= 60; offset++) {
    const date = shiftDateKey(DEFAULT_DATE_ISO, -offset);
    const mod = offset % 7;
    let count = 0;
    if (mod === 0) count = 6;
    else if (mod === 1 || mod === 3) count = 4;
    else if (mod === 2 || mod === 5) count = 2;
    else if (mod === 4) count = 5;

    if (count > 0) {
      logs.push({
        date,
        completedHabitIds: allIds.slice(0, count),
      });
    }
  }

  return logs;
}

export interface ExtendedSampleModules {
  scheduleBlocks: ScheduleBlock[];
  groceries: GroceryItem[];
  mealPlans: MealPlanDay[];
  routines: RoutineStep[];
  supplements: SupplementItem[];
  workouts: WorkoutEntry[];
  notes: NoteEntry[];
  bills: RecurringBill[];
  assistantMessages: AssistantMessage[];
}

export function createExtendedSampleModules(): ExtendedSampleModules {
  return {
    scheduleBlocks: [
      {
        id: "sb-1",
        date: DEFAULT_DATE_ISO,
        time: "09:00",
        title: "Deep focus work session",
        category: "work",
        completed: true,
      },
      {
        id: "sb-2",
        date: DEFAULT_DATE_ISO,
        time: "12:30",
        title: "Lunch & balcony sunlight",
        category: "self",
        completed: true,
      },
      {
        id: "sb-3",
        date: DEFAULT_DATE_ISO,
        time: "17:00",
        title: "Walk & movement stretch",
        category: "fitness",
        completed: false,
      },
      {
        id: "sb-4",
        date: DEFAULT_DATE_ISO,
        time: "21:30",
        title: "Digital sunset & 10 pages reading",
        category: "home",
        completed: false,
      },
    ],
    groceries: [
      { id: "gr-1", name: "Avocados", qty: "3", category: "Produce", done: false },
      { id: "gr-2", name: "Spinach", qty: "2 bunches", category: "Produce", done: true },
      { id: "gr-3", name: "Cherry tomatoes", qty: "500 g", category: "Produce", done: false },
      { id: "gr-4", name: "Oat milk", qty: "2 cartons", category: "Dairy", done: false },
      { id: "gr-5", name: "Greek yogurt", qty: "1 tub", category: "Dairy", done: true },
      { id: "gr-6", name: "Rolled oats", qty: "1 kg", category: "Pantry", done: false },
      { id: "gr-7", name: "Olive oil", qty: "1 bottle", category: "Pantry", done: false },
      { id: "gr-8", name: "Beeswax candles", qty: "2", category: "Other", done: false },
    ],
    mealPlans: [
      {
        date: DEFAULT_DATE_ISO,
        breakfast: "Oats with banana & chia",
        lunch: "Paneer spinach bowl",
        dinner: "Roasted veggies & dal",
        snack: "Handful of almonds",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 1),
        breakfast: "Poha with peanuts",
        lunch: "Farmers' market bowl",
        dinner: "Weekend family dinner",
        snack: "Citrus slices",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 2),
        breakfast: "Slow Sunday pancakes",
        lunch: "Herb soup & salad",
        dinner: "Prep bowls for the week",
        snack: "Mint herbal tea",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 3),
        breakfast: "Avocado sourdough toast",
        lunch: "Chickpea grain salad",
        dinner: "Tofu vegetable stir-fry",
        snack: "Yogurt & berries",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 4),
        breakfast: "Berry protein smoothie",
        lunch: "Leftover stir-fry",
        dinner: "Tomato basil soup & toast",
        snack: "Green tea & fruit",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 5),
        breakfast: "Masala omelette & greens",
        lunch: "Quinoa avocado bowl",
        dinner: "Homemade pesto pasta",
        snack: "Roasted chickpeas",
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, 6),
        breakfast: "Oat milk latte & oats",
        lunch: "Mediterranean wrap",
        dinner: "Simple khichdi & curd",
        snack: "Dark chocolate square",
      },
    ],
    routines: [
      {
        id: "rt-1",
        period: "morning",
        title: "Drink a glass of water",
        time: "07:30",
        completedDates: [DEFAULT_DATE_ISO],
      },
      {
        id: "rt-2",
        period: "morning",
        title: "Five-minute stretch",
        time: "07:45",
        completedDates: [DEFAULT_DATE_ISO],
      },
      {
        id: "rt-3",
        period: "morning",
        title: "Sunlight & gratitude line",
        time: "08:15",
        completedDates: [],
      },
      {
        id: "rt-4",
        period: "evening",
        title: "Tidy desk & tomorrow's top 3",
        time: "20:30",
        completedDates: [],
      },
      {
        id: "rt-5",
        period: "evening",
        title: "Phone on charge, lights low",
        time: "22:00",
        completedDates: [],
      },
    ],
    supplements: [
      {
        id: "sup-1",
        name: "Omega 3",
        dosage: "1000 mg",
        time: "08:30",
        takenDates: [DEFAULT_DATE_ISO],
      },
      {
        id: "sup-2",
        name: "Vitamin D3",
        dosage: "2000 IU",
        time: "09:00",
        takenDates: [],
      },
      {
        id: "sup-3",
        name: "Magnesium",
        dosage: "300 mg",
        time: "21:30",
        takenDates: [],
      },
    ],
    workouts: [
      {
        id: "wk-1",
        date: DEFAULT_DATE_ISO,
        title: "Morning yoga",
        minutes: 30,
        time: "08:00",
        completed: true,
      },
      {
        id: "wk-2",
        date: shiftDateKey(DEFAULT_DATE_ISO, -1),
        title: "Evening walk",
        minutes: 40,
        time: "18:00",
        completed: true,
      },
      {
        id: "wk-3",
        date: shiftDateKey(DEFAULT_DATE_ISO, -2),
        title: "Strength training",
        minutes: 45,
        time: "17:30",
        completed: true,
      },
      {
        id: "wk-4",
        date: shiftDateKey(DEFAULT_DATE_ISO, -5),
        title: "Easy run",
        minutes: 30,
        time: "07:30",
        completed: true,
      },
      {
        id: "wk-5",
        date: shiftDateKey(DEFAULT_DATE_ISO, -8),
        title: "Pilates flow",
        minutes: 35,
        time: "09:00",
        completed: true,
      },
    ],
    notes: [
      {
        id: "note-1",
        title: "Ideas for the week",
        body: "Keep mornings slow and screen-free for the first 30 minutes.\n\nFinish one focused sprint before noon every day.",
        updatedAt: `${DEFAULT_DATE_ISO}T09:15:00.000Z`,
      },
      {
        id: "note-2",
        title: "Reading notes — Atomic Habits",
        body: "1. Make habits obvious, attractive, easy, and satisfying.\n2. Never miss twice in a row.\n3. Track small wins daily.",
        updatedAt: `${shiftDateKey(DEFAULT_DATE_ISO, -1)}T18:40:00.000Z`,
      },
      {
        id: "note-3",
        title: `${CURRENT_YEAR} Calm System`,
        body: "Everything saved offline on this device first — sync when needed.\nFocus on 3 priorities per day instead of long endless lists.",
        updatedAt: `${shiftDateKey(DEFAULT_DATE_ISO, -2)}T14:20:00.000Z`,
      },
    ],
    bills: [
      {
        id: "bill-1",
        title: "Fiber Internet",
        amount: 999,
        dueDay: 5,
        paidMonths: [`${CURRENT_YEAR - 1}-12`],
      },
      {
        id: "bill-2",
        title: "Mobile & Cloud Plan",
        amount: 499,
        dueDay: 12,
        paidMonths: [`${CURRENT_YEAR - 1}-12`],
      },
      {
        id: "bill-3",
        title: "Electricity & Water",
        amount: 1450,
        dueDay: 18,
        paidMonths: [`${CURRENT_YEAR - 1}-12`],
      },
    ],
    assistantMessages: [
      {
        id: "asst-welcome",
        role: "assistant",
        text: "Hi! Tell me what to add, log expenses or water, check your progress, or plan your day. Everything runs locally on your device.",
        timestamp: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
    ],
  };
}

export function createSampleData(): PlannerDataPayload {
  const extended = createExtendedSampleModules();

  return {
    version: 2,
    habits: [
      {
        id: "habit-read",
        title: "Read",
        targetLabel: "10 pages",
        colorToken: "--habit-tile-1",
        flowerVariant: 1,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "self",
      },
      {
        id: "habit-move",
        title: "Move",
        targetLabel: "20 minutes",
        colorToken: "--habit-tile-2",
        flowerVariant: 2,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "fitness",
      },
      {
        id: "habit-meditate",
        title: "Meditate",
        targetLabel: "5 minutes",
        colorToken: "--habit-tile-3",
        flowerVariant: 3,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "self",
      },
      {
        id: "habit-walk",
        title: "Walk",
        targetLabel: "5,000 steps",
        colorToken: "--habit-tile-4",
        flowerVariant: 4,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "fitness",
      },
      {
        id: "habit-journal",
        title: "Journal",
        targetLabel: "One line",
        colorToken: "--habit-tile-5",
        flowerVariant: 5,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "self",
      },
      {
        id: "habit-sleep",
        title: "Sleep early",
        targetLabel: "Before 11 pm",
        colorToken: "--habit-tile-6",
        flowerVariant: 6,
        archived: false,
        createdAt: `${CURRENT_YEAR}-01-01T08:00:01.000Z`,
        category: "self",
      },
    ],
    habitLogs: buildSampleHabitLogs(),
    tasks: [
      {
        id: "task-1",
        title: "Plan the week",
        date: DEFAULT_DATE_ISO,
        time: "09:00",
        completed: true,
        projectId: "proj-1",
        category: "work",
        priority: 1,
        topThree: true,
      },
      {
        id: "task-2",
        title: "Reading break",
        date: DEFAULT_DATE_ISO,
        time: "12:00",
        completed: true,
        category: "self",
        priority: 2,
        topThree: true,
      },
      {
        id: "task-3",
        title: "Evening walk",
        date: DEFAULT_DATE_ISO,
        time: "18:00",
        completed: false,
        category: "fitness",
        priority: 1,
        topThree: true,
      },
      {
        id: "task-4",
        title: "Evening walk",
        date: shiftDateKey(DEFAULT_DATE_ISO, 2),
        time: "18:00",
        completed: false,
        category: "fitness",
        priority: 2,
      },
      {
        id: "task-5",
        title: "Review goals",
        date: shiftDateKey(DEFAULT_DATE_ISO, 4),
        time: "10:00",
        completed: false,
        projectId: "proj-1",
        category: "work",
        priority: 1,
      },
    ],
    goals: [
      {
        id: "goal-1",
        title: "Build an emergency fund",
        targetDate: `31 Dec ${CURRENT_YEAR}`,
        progress: 40,
        notes: "Save a little each month",
        category: "personal",
        milestones: [
          { id: "gm-1", title: "Open dedicated savings bucket", completed: true },
          { id: "gm-2", title: "Save first ₹25,000 buffer", completed: true },
          { id: "gm-3", title: "Reach 3 months runway", completed: false },
          { id: "gm-4", title: "Automate monthly transfer", completed: false },
          { id: "gm-5", title: "Reach 6 months runway", completed: false },
        ],
      },
      {
        id: "goal-2",
        title: "Read 12 books",
        targetDate: `31 Dec ${CURRENT_YEAR}`,
        progress: 25,
        notes: "Build a daily reading habit",
        category: "self",
        milestones: [
          { id: "gm-6", title: "Finish 3 books in Q1", completed: true },
          { id: "gm-7", title: "Finish 6 books by June", completed: false },
          { id: "gm-8", title: "Finish 9 books by September", completed: false },
          { id: "gm-9", title: "Finish all 12 books", completed: false },
        ],
      },
      {
        id: "goal-3",
        title: "Learn a new skill",
        targetDate: `30 Jun ${CURRENT_YEAR}`,
        progress: 20,
        notes: "Practice 20 mins every day",
        category: "work",
        milestones: [
          { id: "gm-10", title: "Choose syllabus & resources", completed: true },
          { id: "gm-11", title: "Complete foundations", completed: false },
          { id: "gm-12", title: "Build 2 mini projects", completed: false },
          { id: "gm-13", title: "Publish showcase", completed: false },
          { id: "gm-14", title: "Share write-up", completed: false },
        ],
      },
    ],
    visionBoard: [
      {
        id: "vis-1",
        title: "A calmer daily routine",
        year: CURRENT_YEAR,
        span: "2x1",
        accentColor: "#2a4b4a",
        emoji: "🌿",
      },
      {
        id: "vis-2",
        title: "A healthier, stronger me",
        year: CURRENT_YEAR,
        span: "1x1",
        accentColor: "#694935",
        emoji: "🏃",
      },
      {
        id: "vis-3",
        title: "Travel somewhere new",
        year: CURRENT_YEAR,
        span: "1x1",
        accentColor: "#2e4260",
        emoji: "🌊",
      },
      {
        id: "vis-4",
        title: "Unhurried mornings with books & tea",
        year: CURRENT_YEAR,
        span: "2x1",
        accentColor: "#51446c",
        emoji: "☕",
      },
    ],
    wellnessDays: [
      {
        date: DEFAULT_DATE_ISO,
        waterGlasses: 4,
        sleepHours: 7.5,
        mood: 4,
        energyPercent: 75,
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, -1),
        waterGlasses: 6,
        sleepHours: 8.0,
        mood: 5,
        energyPercent: 85,
      },
    ],
    journalEntries: [
      {
        date: DEFAULT_DATE_ISO,
        mindText:
          `A fresh start for ${CURRENT_YEAR}. I want to make more time for the things that matter most.`,
        gratitudeItems:
          "A peaceful morning\nMy family and friends\nThe chance to learn something new",
        updatedAt: `${DEFAULT_DATE_ISO}T09:15:00.000Z`,
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, -1),
        mindText: "A good evening walk.",
        gratitudeItems: "Clear winter sky\nWarm tea\nQuiet reading time",
        updatedAt: `${shiftDateKey(DEFAULT_DATE_ISO, -1)}T20:00:00.000Z`,
      },
      {
        date: shiftDateKey(DEFAULT_DATE_ISO, -2),
        mindText: "Taking small steps toward my goals.",
        gratitudeItems: "Restful sleep\nSupportive peers\nFresh notebook",
        updatedAt: `${shiftDateKey(DEFAULT_DATE_ISO, -2)}T19:30:00.000Z`,
      },
    ],
    books: [
      {
        id: "book-1",
        title: "Atomic Habits",
        spineColor: "#285943",
        heightPx: 192,
        progressPercent: 40,
        updatedAt: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
      {
        id: "book-2",
        title: "Deep Work",
        spineColor: "#8f4a56",
        heightPx: 212,
        progressPercent: 30,
        updatedAt: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
      {
        id: "book-3",
        title: "Essentialism",
        spineColor: "#32589e",
        heightPx: 198,
        progressPercent: 15,
        updatedAt: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
      {
        id: "book-4",
        title: "The One Thing",
        spineColor: "#634c8c",
        heightPx: 222,
        progressPercent: 0,
        updatedAt: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
    ],
    transactions: [
      {
        id: "tx-1",
        title: "Monthly salary",
        date: DEFAULT_DATE_ISO,
        type: "income",
        category: "Salary",
        amount: 35000,
      },
      {
        id: "tx-2",
        title: "Groceries",
        date: DEFAULT_DATE_ISO,
        type: "expense",
        category: "Food",
        amount: 1200,
      },
      {
        id: "tx-3",
        title: "Commute",
        date: DEFAULT_DATE_ISO,
        type: "expense",
        category: "Travel",
        amount: 450,
      },
      {
        id: "tx-4",
        title: "Phone and utilities",
        date: shiftDateKey(DEFAULT_DATE_ISO, -1),
        type: "expense",
        category: "Bills",
        amount: 2800,
      },
      {
        id: "tx-5",
        title: "Lunch",
        date: DEFAULT_DATE_ISO,
        type: "expense",
        category: "Food",
        amount: 250,
      },
      {
        id: "tx-6",
        title: "Savings transfer",
        date: DEFAULT_DATE_ISO,
        type: "savings",
        category: "Savings",
        amount: 5000,
      },
    ],
    projects: [
      {
        id: "proj-1",
        title: `${CURRENT_YEAR} Reset & Systems`,
        description:
          "Set up weekly planning rhythms, reading goals, and budget targets.",
        targetDate: `31 Jan ${CURRENT_YEAR}`,
        status: "active",
        priority: 1,
        milestones: [
          {
            id: "ms-1",
            title: "Plan the week",
            completed: true,
            linkedTaskId: "task-1",
          },
          {
            id: "ms-2",
            title: "Review goals",
            completed: false,
            linkedTaskId: "task-5",
          },
        ],
      },
    ],
    settings: {
      name: "Friend",
      dailyWaterGoal: 8,
      currencySymbol: "₹",
      waterUnit: "ml",
      monthlyBudget: 20000,
      theme: "midnight",
      language: "en",
      categoryColors: { ...DEFAULT_CATEGORY_COLORS },
    },
    ...extended,
  };
}

export function createEmptyData(
  existingSettings?: PlannerDataPayload["settings"]
): PlannerDataPayload {
  return {
    version: 2,
    habits: [],
    habitLogs: [],
    tasks: [],
    goals: [],
    visionBoard: [],
    wellnessDays: [],
    journalEntries: [],
    books: [],
    transactions: [],
    projects: [],
    scheduleBlocks: [],
    groceries: [],
    mealPlans: [],
    routines: [],
    supplements: [],
    workouts: [],
    notes: [],
    bills: [],
    assistantMessages: [
      {
        id: "asst-welcome",
        role: "assistant",
        text: "Fresh slate ready! Try typing: add task review notes at 5pm",
        timestamp: `${DEFAULT_DATE_ISO}T08:00:00.000Z`,
      },
    ],
    settings: existingSettings ?? {
      name: "Friend",
      dailyWaterGoal: 8,
      currencySymbol: "₹",
      waterUnit: "ml",
      monthlyBudget: 20000,
      theme: "midnight",
      language: "en",
      categoryColors: { ...DEFAULT_CATEGORY_COLORS },
    },
  };
}
