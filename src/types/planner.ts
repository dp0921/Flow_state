import {
  CategoryColorMap,
  LanguageCode,
  PlannerCategory,
  ThemeId,
} from "@/config/app";
export type { ThemeId, LanguageCode, PlannerCategory, CategoryColorMap };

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
  category?: PlannerCategory;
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
  durationMinutes?: number;
  location?: string;
  description?: string;
  completed: boolean;
  projectId?: string;
  category?: PlannerCategory;
  priority?: 1 | 2 | 3;
  topThree?: boolean;
  updatedAt?: string;
  googleEventId?: string;
  googleCalendarId?: string;
  googleUpdatedAt?: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  targetDate: string; // Display or YYYY-MM-DD
  progress: number; // 0..100
  notes: string;
  category?: PlannerCategory;
  milestones?: GoalMilestone[];
}

export type VisionSpan = "1x1" | "2x1" | "1x2" | "2x2";

export interface VisionItem {
  id: string;
  title: string;
  year: number;
  span?: VisionSpan;
  accentColor?: string;
  emoji?: string;
  imageUrl?: string;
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

export type ProjectStatus =
  | "not_started"
  | "active"
  | "blocked"
  | "completed"
  | "paused";

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
  linkedTaskId?: string;
  targetDate?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  status: ProjectStatus;
  archived?: boolean;
  milestones: ProjectMilestone[];
  priority?: 1 | 2 | 3;
}

export interface ScheduleBlock {
  id: string;
  date: string; // Local YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes?: number;
  allDay?: boolean;
  location?: string;
  description?: string;
  title: string;
  category: PlannerCategory;
  completed: boolean;
  updatedAt?: string;
  googleEventId?: string;
  googleCalendarId?: string;
  googleUpdatedAt?: string;
}

export interface DeletedGoogleEventTombstone {
  flowStateId?: string;
  googleEventId?: string;
  calendarId?: string;
  deletedAt: string;
}

export type GroceryAisle = "Produce" | "Dairy" | "Pantry" | "Other";

export interface GroceryItem {
  id: string;
  name: string;
  qty: string;
  category: GroceryAisle;
  done: boolean;
}

export interface MealPlanDay {
  date: string; // Local YYYY-MM-DD
  breakfast: string;
  lunch: string;
  dinner: string;
  snack: string;
}

export interface RoutineStep {
  id: string;
  period: "morning" | "evening";
  title: string;
  time: string;
  completedDates: string[];
}

export interface SupplementItem {
  id: string;
  name: string;
  dosage: string;
  time: string;
  takenDates: string[];
}

export interface WorkoutEntry {
  id: string;
  date: string; // Local YYYY-MM-DD
  title: string;
  minutes: number;
  time: string;
  completed: boolean;
}

export interface NoteEntry {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  amount: number;
  dueDay: number;
  paidMonths: string[]; // e.g. ["2027-01"]
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}

export type AssistantPrivacyMode =
  | "offline_only"
  | "privacy_proxy"
  | "byok";

export interface UserSettings {
  name: string;
  dailyWaterGoal: number;
  currencySymbol: CurrencySymbol;
  waterUnit: WaterUnit;
  monthlyBudget: number;
  theme: ThemeId;
  language?: LanguageCode;
  categoryColors?: CategoryColorMap;
  assistantPrivacyMode?: AssistantPrivacyMode;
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
  scheduleBlocks?: ScheduleBlock[];
  groceries?: GroceryItem[];
  mealPlans?: MealPlanDay[];
  routines?: RoutineStep[];
  supplements?: SupplementItem[];
  workouts?: WorkoutEntry[];
  notes?: NoteEntry[];
  bills?: RecurringBill[];
  assistantMessages?: AssistantMessage[];
  deletedGoogleEvents?: DeletedGoogleEventTombstone[];
}
