export type OverviewWidgetId =
  | "focus_timer"
  | "habit_garden"
  | "seven_day_strip"
  | "daily_habits"
  | "quick_tasks"
  | "water_tracker"
  | "sleep_tracker"
  | "mood_energy"
  | "balance_pebbles"
  | "time_blocking";

export type LayoutPreset = "minimal_focus" | "holistic" | "custom";

export interface OverviewLayoutConfig {
  preset: LayoutPreset;
  order: OverviewWidgetId[];
  hidden: OverviewWidgetId[];
}

export const OVERVIEW_WIDGET_LABELS: Record<OverviewWidgetId, string> = {
  focus_timer: "Focus Timer",
  habit_garden: "Habit Garden",
  seven_day_strip: "7-Day Strip",
  daily_habits: "Daily Habits",
  quick_tasks: "Quick Tasks",
  water_tracker: "Water Tracker",
  sleep_tracker: "Sleep Tracker",
  mood_energy: "Mood & Energy",
  balance_pebbles: "Balance Pebbles",
  time_blocking: "Time-blocking Schedule",
};

export const LAYOUT_PRESETS: Record<
  Exclude<LayoutPreset, "custom">,
  OverviewWidgetId[]
> = {
  minimal_focus: ["focus_timer", "quick_tasks", "time_blocking"],
  holistic: [
    "focus_timer",
    "habit_garden",
    "seven_day_strip",
    "daily_habits",
    "quick_tasks",
    "water_tracker",
    "sleep_tracker",
    "mood_energy",
    "balance_pebbles",
    "time_blocking",
  ],
};

const STORAGE_KEY = "flow_state_overview_layout_v1";

export function getDefaultOverviewLayout(): OverviewLayoutConfig {
  return {
    preset: "holistic",
    order: [...LAYOUT_PRESETS.holistic],
    hidden: [],
  };
}

export function sanitizeOverviewLayout(
  raw: unknown
): OverviewLayoutConfig {
  const validSet = new Set<OverviewWidgetId>(LAYOUT_PRESETS.holistic);
  if (!raw || typeof raw !== "object") return getDefaultOverviewLayout();
  const obj = raw as Partial<OverviewLayoutConfig>;

  const order: OverviewWidgetId[] = [];
  if (Array.isArray(obj.order)) {
    for (const id of obj.order) {
      if (
        typeof id === "string" &&
        validSet.has(id as OverviewWidgetId) &&
        !order.includes(id as OverviewWidgetId)
      ) {
        order.push(id as OverviewWidgetId);
      }
    }
  }
  for (const id of LAYOUT_PRESETS.holistic) {
    if (!order.includes(id)) order.push(id);
  }

  const hidden: OverviewWidgetId[] = Array.isArray(obj.hidden)
    ? Array.from(
        new Set(
          obj.hidden.filter(
            (id): id is OverviewWidgetId =>
              typeof id === "string" && validSet.has(id as OverviewWidgetId)
          )
        )
      )
    : [];

  const preset: LayoutPreset =
    obj.preset === "minimal_focus" ||
    obj.preset === "holistic" ||
    obj.preset === "custom"
      ? obj.preset
      : "custom";

  return { preset, order, hidden };
}

export function loadOverviewLayout(): OverviewLayoutConfig {
  if (typeof window === "undefined") return getDefaultOverviewLayout();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultOverviewLayout();
    return sanitizeOverviewLayout(JSON.parse(raw));
  } catch {
    return getDefaultOverviewLayout();
  }
}

export function saveOverviewLayout(config: OverviewLayoutConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyOverviewPreset(
  preset: Exclude<LayoutPreset, "custom">
): OverviewLayoutConfig {
  if (preset === "minimal_focus") {
    const minimalSet = new Set<OverviewWidgetId>(LAYOUT_PRESETS.minimal_focus);
    return {
      preset: "minimal_focus",
      order: [
        ...LAYOUT_PRESETS.minimal_focus,
        ...LAYOUT_PRESETS.holistic.filter((id) => !minimalSet.has(id)),
      ],
      hidden: LAYOUT_PRESETS.holistic.filter((id) => !minimalSet.has(id)),
    };
  }
  return {
    preset: "holistic",
    order: [...LAYOUT_PRESETS.holistic],
    hidden: [],
  };
}
