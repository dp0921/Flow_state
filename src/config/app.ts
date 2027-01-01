export const APP_NAME = "flow_state";
export const CURRENT_YEAR = 2027;
export const DEFAULT_DATE_ISO = `${CURRENT_YEAR}-01-01`;

export function getAppBadge(year: number = CURRENT_YEAR): string {
  return `PRO · ${year}`;
}

export type ThemeId =
  | "midnight"
  | "forest"
  | "lavender"
  | "rose"
  | "paper"
  | "charcoal";

export type LanguageCode = "en" | "hi" | "es";

export type PlannerCategory =
  | "work"
  | "fitness"
  | "self"
  | "home"
  | "personal";

export type CategoryColorMap = Record<PlannerCategory, string>;

export const DEFAULT_CATEGORY_COLORS: CategoryColorMap = {
  work: "#D98E4A",
  fitness: "#8DA585",
  self: "#D9A0A6",
  home: "#E58872",
  personal: "#F0B893",
};

export const CATEGORY_LABELS: Record<PlannerCategory, string> = {
  work: "Work",
  fitness: "Fitness",
  self: "Self-care",
  home: "Home",
  personal: "Personal",
};

export type NavRouteId =
  | "overview"
  | "calendar"
  | "habits"
  | "goals"
  | "assistant"
  | "groceries"
  | "journal"
  | "wellness"
  | "finance"
  | "bookshelf"
  | "projects"
  | "year-review"
  | "settings";

export interface NavItemConfig {
  id: NavRouteId;
  label: string;
  section: "WORKSPACE" | "LIFE" | "PERSONAL";
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: "overview", label: "Overview", section: "WORKSPACE" },
  { id: "calendar", label: "Calendar", section: "WORKSPACE" },
  { id: "habits", label: "Habits & Routines", section: "WORKSPACE" },
  { id: "goals", label: "Goals & Vision", section: "WORKSPACE" },
  { id: "assistant", label: "Assistant", section: "WORKSPACE" },
  { id: "groceries", label: "Groceries & Meals", section: "LIFE" },
  { id: "journal", label: "Journal & Notes", section: "LIFE" },
  { id: "wellness", label: "Wellness & Fitness", section: "LIFE" },
  { id: "finance", label: "Finance", section: "LIFE" },
  { id: "bookshelf", label: "Bookshelf", section: "LIFE" },
  { id: "projects", label: "Projects", section: "LIFE" },
  { id: "year-review", label: "Year review", section: "PERSONAL" },
  { id: "settings", label: "Settings", section: "PERSONAL" },
];

export const THEMES: { id: ThemeId; label: string; dotColor: string }[] = [
  { id: "midnight", label: "Midnight", dotColor: "#4362c3" },
  { id: "forest", label: "Forest", dotColor: "#10b981" },
  { id: "lavender", label: "Lavender", dotColor: "#a78bfa" },
  { id: "rose", label: "Rose", dotColor: "#f472b6" },
  { id: "paper", label: "Paper Light", dotColor: "#D98E4A" },
  { id: "charcoal", label: "Warm Dark", dotColor: "#2F2A25" },
];

export const LANGUAGES: { id: LanguageCode; label: string; shortLabel: string }[] =
  [
    { id: "en", label: "English", shortLabel: "EN" },
    { id: "hi", label: "हिन्दी", shortLabel: "हिं" },
    { id: "es", label: "Español", shortLabel: "ES" },
  ];
