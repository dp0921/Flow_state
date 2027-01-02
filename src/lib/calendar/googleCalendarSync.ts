import { addDays, format, isValid, parse } from "date-fns";
import { PlannerDataPayload } from "@/types/planner";

export interface GoogleCalendarEventInput {
  flowStateId: string;
  summary: string;
  description: string;
  location?: string;
  start: { date: string } | { dateTime: string; timeZone: string };
  end: { date: string } | { dateTime: string; timeZone: string };
  extendedProperties: {
    private: {
      flowStateSource: "flow_state";
      flowStateId: string;
    };
  };
}

export interface BuildGoogleEventsOptions {
  timeZone?: string;
  includeCompleted?: boolean;
  includeGoals?: boolean;
}

function parseFlexibleTargetDate(raw: string): string | null {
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

function buildTimedRange(
  dateKey: string,
  timeStr: string,
  durationMinutes: number,
  timeZone: string
): { start: { dateTime: string; timeZone: string }; end: { dateTime: string; timeZone: string } } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const base = parse(
    `${dateKey} ${match[1].padStart(2, "0")}:${match[2]}`,
    "yyyy-MM-dd HH:mm",
    new Date()
  );
  if (!isValid(base)) return null;
  const end = new Date(base.getTime() + durationMinutes * 60_000);
  return {
    start: { dateTime: format(base, "yyyy-MM-dd'T'HH:mm:ss"), timeZone },
    end: { dateTime: format(end, "yyyy-MM-dd'T'HH:mm:ss"), timeZone },
  };
}

function nextDayIso(dateKey: string): string {
  const d = parse(dateKey, "yyyy-MM-dd", new Date());
  if (!isValid(d)) return dateKey;
  return format(addDays(d, 1), "yyyy-MM-dd");
}

/**
 * Convert PlannerDataPayload items into idempotent Google Calendar v3 event payloads.
 */
export function buildGoogleCalendarEvents(
  payload: Pick<PlannerDataPayload, "tasks" | "scheduleBlocks" | "goals">,
  options: BuildGoogleEventsOptions = {}
): GoogleCalendarEventInput[] {
  const {
    timeZone = "UTC",
    includeCompleted = true,
    includeGoals = true,
  } = options;

  const events: GoogleCalendarEventInput[] = [];

  for (const task of payload.tasks ?? []) {
    if (!includeCompleted && task.completed) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(task.date)) continue;

    const range = task.time
      ? buildTimedRange(
          task.date,
          task.time,
          task.durationMinutes ?? 30,
          timeZone
        )
      : null;
    const flowStateId = `task:${task.id}`;

    events.push({
      flowStateId,
      summary: `${task.completed ? "✓ " : ""}${task.title}`,
      description: [
        task.description || null,
        `Category: ${task.category ?? "personal"}`,
        task.topThree ? "Top 3 Priority" : null,
        `Status: ${task.completed ? "Completed" : "Open"}`,
        "Synced from flow_state",
      ]
        .filter(Boolean)
        .join(" · "),
      ...(task.location ? { location: task.location } : {}),
      start: range ? range.start : { date: task.date },
      end: range ? range.end : { date: nextDayIso(task.date) },
      extendedProperties: {
        private: {
          flowStateSource: "flow_state",
          flowStateId,
        },
      },
    });
  }

  for (const block of payload.scheduleBlocks ?? []) {
    if (!includeCompleted && block.completed) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(block.date)) continue;
    const range = block.allDay
      ? null
      : buildTimedRange(
          block.date,
          block.time,
          block.durationMinutes ?? 60,
          timeZone
        );
    if (!block.allDay && !range) continue;

    const flowStateId = `block:${block.id}`;
    events.push({
      flowStateId,
      summary: `${block.completed ? "✓ " : "⏱ "}${block.title}`,
      description: [
        block.description || null,
        `Time block (${block.category})`,
        "Synced from flow_state",
      ]
        .filter(Boolean)
        .join(" · "),
      ...(block.location ? { location: block.location } : {}),
      start: range ? range.start : { date: block.date },
      end: range ? range.end : { date: nextDayIso(block.date) },
      extendedProperties: {
        private: {
          flowStateSource: "flow_state",
          flowStateId,
        },
      },
    });
  }

  if (includeGoals) {
    for (const goal of payload.goals ?? []) {
      const iso = parseFlexibleTargetDate(goal.targetDate);
      if (!iso) continue;
      const flowStateId = `goal:${goal.id}`;
      events.push({
        flowStateId,
        summary: `🎯 Goal: ${goal.title}`,
        description: `Progress: ${goal.progress}%${
          goal.notes ? ` · ${goal.notes}` : ""
        } · Synced from flow_state`,
        start: { date: iso },
        end: { date: nextDayIso(iso) },
        extendedProperties: {
          private: {
            flowStateSource: "flow_state",
            flowStateId,
          },
        },
      });
    }
  }

  return events;
}
