import { DEFAULT_DATE_ISO } from "@/config/app";
import { shiftDateKey } from "@/lib/date";
import { DailyHabitLog, PlannerDataPayload } from "@/types/planner";

/** Build realistic historical habit logs prior to 2027-01-04 for the 84-day heatmap. */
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

  // Seed deterministic pattern over the previous 60 days so heatmap has 0..100% variety
  for (let offset = 1; offset <= 60; offset++) {
    const date = shiftDateKey(DEFAULT_DATE_ISO, -offset);
    const mod = offset % 7;
    let count = 0;
    if (mod === 0) count = 6;
    else if (mod === 1 || mod === 3) count = 4;
    else if (mod === 2 || mod === 5) count = 2;
    else if (mod === 4) count = 5;
    else count = 0;

    if (count > 0) {
      logs.push({
        date,
        completedHabitIds: allIds.slice(0, count),
      });
    }
  }

  return logs;
}

export function createSampleData(): PlannerDataPayload {
  return {
    version: 1,
    habits: [
      {
        id: "habit-read",
        title: "Read",
        targetLabel: "10 pages",
        colorToken: "--habit-tile-1",
        flowerVariant: 1,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
      {
        id: "habit-move",
        title: "Move",
        targetLabel: "20 minutes",
        colorToken: "--habit-tile-2",
        flowerVariant: 2,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
      {
        id: "habit-meditate",
        title: "Meditate",
        targetLabel: "5 minutes",
        colorToken: "--habit-tile-3",
        flowerVariant: 3,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
      {
        id: "habit-walk",
        title: "Walk",
        targetLabel: "5,000 steps",
        colorToken: "--habit-tile-4",
        flowerVariant: 4,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
      {
        id: "habit-journal",
        title: "Journal",
        targetLabel: "One line",
        colorToken: "--habit-tile-5",
        flowerVariant: 5,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
      {
        id: "habit-sleep",
        title: "Sleep early",
        targetLabel: "Before 11 pm",
        colorToken: "--habit-tile-6",
        flowerVariant: 6,
        archived: false,
        createdAt: "2027-01-01T08:00:01.000Z",
      },
    ],
    habitLogs: buildSampleHabitLogs(),
    tasks: [
      {
        id: "task-1",
        title: "Plan the week",
        date: "2027-01-04",
        time: "09:00",
        completed: true,
        projectId: "proj-1",
      },
      {
        id: "task-2",
        title: "Reading break",
        date: "2027-01-04",
        time: "12:00",
        completed: true,
      },
      {
        id: "task-3",
        title: "Evening walk",
        date: "2027-01-04",
        time: "18:00",
        completed: false,
      },
      {
        id: "task-4",
        title: "Evening walk",
        date: "2027-01-06",
        time: "18:00",
        completed: false,
      },
      {
        id: "task-5",
        title: "Review goals",
        date: "2027-01-08",
        time: "10:00",
        completed: false,
        projectId: "proj-1",
      },
    ],
    goals: [
      {
        id: "goal-1",
        title: "Build an emergency fund",
        targetDate: "31 Dec 2027",
        progress: 40,
        notes: "Save a little each month",
      },
      {
        id: "goal-2",
        title: "Read 12 books",
        targetDate: "31 Dec 2027",
        progress: 25,
        notes: "Build a daily reading habit",
      },
      {
        id: "goal-3",
        title: "Learn a new skill",
        targetDate: "30 Jun 2027",
        progress: 20,
        notes: "Practice 20 mins every day",
      },
    ],
    visionBoard: [
      { id: "vis-1", title: "A calmer daily routine", year: 2027 },
      { id: "vis-2", title: "A healthier, stronger me", year: 2027 },
      { id: "vis-3", title: "Travel somewhere new", year: 2027 },
    ],
    wellnessDays: [
      {
        date: "2027-01-04",
        waterGlasses: 4,
        sleepHours: 7.5,
        mood: 4,
        energyPercent: 75,
      },
      {
        date: "2027-01-03",
        waterGlasses: 6,
        sleepHours: 8.0,
        mood: 5,
        energyPercent: 85,
      },
    ],
    journalEntries: [
      {
        date: "2027-01-04",
        mindText:
          "A fresh start for 2027. I want to make more time for the things that matter most.",
        gratitudeItems:
          "A peaceful morning\nMy family and friends\nThe chance to learn something new",
        updatedAt: "2027-01-04T09:15:00.000Z",
      },
      {
        date: "2027-01-03",
        mindText: "A good evening walk.",
        gratitudeItems: "Clear winter sky\nWarm tea\nQuiet reading time",
        updatedAt: "2027-01-03T20:00:00.000Z",
      },
      {
        date: "2027-01-02",
        mindText: "Taking small steps toward my goals.",
        gratitudeItems: "Restful sleep\nSupportive peers\nFresh notebook",
        updatedAt: "2027-01-02T19:30:00.000Z",
      },
    ],
    books: [
      {
        id: "book-1",
        title: "Atomic Habits",
        spineColor: "#285943",
        heightPx: 192,
        progressPercent: 40,
        updatedAt: "2027-01-04T08:00:00.000Z",
      },
      {
        id: "book-2",
        title: "Deep Work",
        spineColor: "#8f4a56",
        heightPx: 212,
        progressPercent: 30,
        updatedAt: "2027-01-04T08:00:00.000Z",
      },
      {
        id: "book-3",
        title: "Essentialism",
        spineColor: "#32589e",
        heightPx: 198,
        progressPercent: 15,
        updatedAt: "2027-01-04T08:00:00.000Z",
      },
      {
        id: "book-4",
        title: "The One Thing",
        spineColor: "#634c8c",
        heightPx: 222,
        progressPercent: 0,
        updatedAt: "2027-01-04T08:00:00.000Z",
      },
    ],
    transactions: [
      {
        id: "tx-1",
        title: "Monthly salary",
        date: "2027-01-04",
        type: "income",
        category: "Salary",
        amount: 35000,
      },
      {
        id: "tx-2",
        title: "Groceries",
        date: "2027-01-04",
        type: "expense",
        category: "Food",
        amount: 1200,
      },
      {
        id: "tx-3",
        title: "Commute",
        date: "2027-01-04",
        type: "expense",
        category: "Travel",
        amount: 450,
      },
      {
        id: "tx-4",
        title: "Phone and utilities",
        date: "2027-01-03",
        type: "expense",
        category: "Bills",
        amount: 2800,
      },
      {
        id: "tx-5",
        title: "Lunch",
        date: "2027-01-04",
        type: "expense",
        category: "Food",
        amount: 250,
      },
      {
        id: "tx-6",
        title: "Savings transfer",
        date: "2027-01-04",
        type: "savings",
        category: "Savings",
        amount: 5000,
      },
    ],
    projects: [
      {
        id: "proj-1",
        title: "2027 Reset & Systems",
        description: "Set up weekly planning rhythms, reading goals, and budget targets.",
        targetDate: "31 Jan 2027",
        status: "active",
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
    },
  };
}

export function createEmptyData(existingSettings?: PlannerDataPayload["settings"]): PlannerDataPayload {
  return {
    version: 1,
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
    settings: existingSettings ?? {
      name: "Friend",
      dailyWaterGoal: 8,
      currencySymbol: "₹",
      waterUnit: "ml",
      monthlyBudget: 20000,
      theme: "midnight",
    },
  };
}
