export const APP_NAME = "flow_state";
export const APP_BADGE = "PRO · 2027";
export const DEFAULT_DATE_ISO = "2027-01-04";

export type ThemeId = "midnight" | "forest" | "lavender" | "rose";

export type NavRouteId =
  | "overview"
  | "calendar"
  | "habits"
  | "goals"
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
  { id: "habits", label: "Habits", section: "WORKSPACE" },
  { id: "goals", label: "Goals", section: "WORKSPACE" },
  { id: "journal", label: "Journal", section: "LIFE" },
  { id: "wellness", label: "Wellness", section: "LIFE" },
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
];
