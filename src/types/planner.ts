import { ThemeId } from "@/config/app";
export type { ThemeId };

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type WaterUnit = "ml" | "oz";
export type CurrencySymbol = "₹" | "$" | "€" | "£";

export interface Habit {
  id: string;
  title: string;
  targetLabel: string;
  colorToken: string;
  flowerVariant: number;
  archived: boolean;
  createdAt: string;
}

export interface DailyHabitLog {
  date: string; // Local YYYY-MM-DD
  completedHabitIds: string[];
}

export interface Task {
  id: string;
  title: string;
  date: string; // Local YYYY-MM-DD
  time?: string; // HH:mm
  completed: boolean;
  projectId?: string;
}

export interface Goal {
  id: string;
  title: string;
  targetDate: string; // Display or YYYY-MM-DD
  progress: number; // 0..100
  notes: string;
}

export interface VisionItem {
  id: string;
  title: string;
  year: number;
}

export interface WellnessDay {
  date: string; // Local YYYY-MM-DD
  waterGlasses: number;
  sleepHours: number;
  mood?: MoodLevel;
  energyPercent: number; // 0..100
}

export interface JournalEntry {
  date: string; // Local YYYY-MM-DD
  mindText: string;
  gratitudeItems: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  title: string;
  spineColor: string;
  heightPx: number;
  progressPercent: number; // 0..100
  updatedAt: string;
}

export interface Transaction {
  id: string;
  title: string;
  date: string; // Local YYYY-MM-DD
  type: "income" | "expense" | "savings";
  category: string;
  amount: number;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
  linkedTaskId?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  status: "active" | "completed" | "paused";
  milestones: ProjectMilestone[];
}

export interface UserSettings {
  name: string;
  dailyWaterGoal: number;
  currencySymbol: CurrencySymbol;
  waterUnit: WaterUnit;
  monthlyBudget: number;
  theme: ThemeId;
}

export interface Snapshot {
  id: string;
  createdAt: string;
  summary: string;
  payload: string; // Serialized PlannerDataPayload JSON
}

export interface PlannerDataPayload {
  version: number;
  habits: Habit[];
  habitLogs: DailyHabitLog[];
  tasks: Task[];
  goals: Goal[];
  visionBoard: VisionItem[];
  wellnessDays: WellnessDay[];
  journalEntries: JournalEntry[];
  books: Book[];
  transactions: Transaction[];
  projects: Project[];
  settings: UserSettings;
}
