import { format, isValid, parse } from "date-fns";
import {
  CategoryColorMap,
  DEFAULT_CATEGORY_COLORS,
  PlannerCategory,
} from "@/config/app";
import { Goal, ScheduleBlock, Task } from "@/types/planner";

export type CalendarEventSource = "task" | "block" | "goal";

export interface CalendarDisplayEvent {
  id: string;
  rawId: string;
  sourceKind: CalendarEventSource;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  durationMinutes: number;
  location?: string;
  description?: string;
  category: PlannerCategory;
  colorHex: string;
  completed: boolean;
  isAllDay: boolean;
}

function parseGoalDateIso(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  for (const fmt of ["d MMM yyyy", "dd MMM yyyy", "MMM d, yyyy", "MMMM d, yyyy"]) {
    const parsed = parse(trimmed, fmt, new Date());
    if (isValid(parsed)) {
      return format(parsed, "yyyy-MM-dd");
    }
  }
  return null;
}

/**
 * Merge Tasks, Schedule Blocks, and Goal deadlines into unified Google Calendar
 * style event objects for Day, Week, Month, and Schedule views.
 */
export function buildCalendarDisplayEvents(input: {
  tasks: Task[];
  scheduleBlocks: ScheduleBlock[];
  goals: Goal[];
  categoryColors?: CategoryColorMap;
  enabledCategories: Set<PlannerCategory>;
  showBlocks: boolean;
  showGoals: boolean;
  query?: string;
}): CalendarDisplayEvent[] {
  const colors = input.categoryColors ?? DEFAULT_CATEGORY_COLORS;
  const q = (input.query ?? "").trim().toLowerCase();
  const list: CalendarDisplayEvent[] = [];

  for (const t of input.tasks) {
    const cat: PlannerCategory = t.category ?? "personal";
    if (!input.enabledCategories.has(cat)) continue;
    if (q && !t.title.toLowerCase().includes(q)) continue;
    list.push({
      id: `task:${t.id}`,
      rawId: t.id,
      sourceKind: "task",
      title: t.title,
      date: t.date,
      time: t.time,
      durationMinutes: t.durationMinutes ?? 45,
      location: t.location,
      description: t.description,
      category: cat,
      colorHex: colors[cat] ?? DEFAULT_CATEGORY_COLORS.personal,
      completed: t.completed,
      isAllDay: !t.time,
    });
  }

  if (input.showBlocks) {
    for (const b of input.scheduleBlocks) {
      const cat: PlannerCategory = b.category ?? "work";
      if (!input.enabledCategories.has(cat)) continue;
      if (q && !b.title.toLowerCase().includes(q)) continue;
      list.push({
        id: `block:${b.id}`,
        rawId: b.id,
        sourceKind: "block",
        title: b.title,
        date: b.date,
        time: b.allDay ? undefined : b.time,
        durationMinutes: b.durationMinutes ?? 60,
        location: b.location,
        description: b.description,
        category: cat,
        colorHex: colors[cat] ?? DEFAULT_CATEGORY_COLORS.work,
        completed: b.completed,
        isAllDay: Boolean(b.allDay),
      });
    }
  }

  if (input.showGoals) {
    for (const g of input.goals) {
      const iso = parseGoalDateIso(g.targetDate);
      if (!iso) continue;
      const cat: PlannerCategory = g.category ?? "self";
      if (!input.enabledCategories.has(cat)) continue;
      if (q && !g.title.toLowerCase().includes(q)) continue;
      list.push({
        id: `goal:${g.id}`,
        rawId: g.id,
        sourceKind: "goal",
        title: `Goal: ${g.title} (${g.progress}%)`,
        date: iso,
        durationMinutes: 0,
        category: cat,
        colorHex: colors[cat] ?? DEFAULT_CATEGORY_COLORS.self,
        completed: g.progress >= 100,
        isAllDay: true,
      });
    }
  }

  return list.sort((a, b) => {
    const dc = a.date.localeCompare(b.date);
    if (dc !== 0) return dc;
    return (a.time ?? "00:00").localeCompare(b.time ?? "00:00");
  });
}
