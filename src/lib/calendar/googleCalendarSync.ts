import { addDays, format, isValid, parse } from "date-fns";
import { PlannerCategory } from "@/config/app";
import {
  DeletedGoogleEventTombstone,
  PlannerDataPayload,
  ScheduleBlock,
  Task,
} from "@/types/planner";

export type GoogleSyncDirection = "two_way" | "push_only" | "pull_only";

export interface GoogleCalendarEventInput {
  flowStateId: string;
  googleEventId?: string;
  googleCalendarId?: string;
  updatedAt?: string;
  googleUpdatedAt?: string;
  summary: string;
  description: string;
  location?: string;
  start: { date: string } | { dateTime: string; timeZone: string };
  end: { date: string } | { dateTime: string; timeZone: string };
  extendedProperties: {
    private: {
      flowStateSource: "flow_state";
      flowStateId: string;
      flowStateCategory?: string;
      flowStateKind?: "task" | "block" | "goal";
    };
  };
}

export interface BuildGoogleEventsOptions {
  timeZone?: string;
  includeCompleted?: boolean;
  includeGoals?: boolean;
}

export interface RawGoogleCalendarEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  updated?: string;
  eventType?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string; timeZone?: string };
  attendees?: Array<{ self?: boolean; responseStatus?: string }>;
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

export interface PulledGoogleEvent {
  kind: "task" | "block";
  flowStateId?: string;
  googleEventId: string;
  googleCalendarId: string;
  googleUpdatedAt: string;
  title: string;
  date: string;
  time?: string;
  durationMinutes?: number;
  allDay: boolean;
  location?: string;
  description?: string;
  category: PlannerCategory;
  completed: boolean;
}

export interface GoogleSyncIdBinding {
  flowStateId: string;
  googleEventId: string;
  googleCalendarId: string;
  googleUpdatedAt?: string;
}

export interface TwoWaySyncResponsePayload {
  ok: boolean;
  calendarId: string;
  created: number;
  updated: number;
  pulled: number;
  deletedRemote: number;
  deletedLocal: number;
  idBindings: GoogleSyncIdBinding[];
  pulledEvents: PulledGoogleEvent[];
  removedFlowStateIds: string[];
  removedGoogleEventIds: string[];
  acknowledgedDeletionKeys: string[];
  syncedAt: string;
}

const VALID_CATEGORIES = new Set<PlannerCategory>([
  "work",
  "fitness",
  "self",
  "home",
  "personal",
]);

function parseCategory(raw?: string): PlannerCategory {
  if (raw && VALID_CATEGORIES.has(raw as PlannerCategory)) {
    return raw as PlannerCategory;
  }
  return "personal";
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
): {
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
} | null {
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
 * Remove auto-generated flow_state footer metadata from event descriptions so
 * round-trip syncing stays clean and does not duplicate metadata strings.
 */
export function stripFlowStateDescriptionMetadata(
  raw?: string
): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/\s*·\s*(Category:\s*[^·]+·\s*)?(Top 3 Priority\s*·\s*)?Status:\s*(Completed|Open)\s*·\s*Synced from flow_state\s*$/i, "")
    .replace(/\s*·\s*Time block\s*\([^)]+\)\s*·\s*Synced from flow_state\s*$/i, "")
    .replace(/^Category:\s*[^·]+·\s*(Top 3 Priority\s*·\s*)?Status:\s*(Completed|Open)\s*·\s*Synced from flow_state\s*$/i, "")
    .replace(/^Time block\s*\([^)]+\)\s*·\s*Synced from flow_state\s*$/i, "")
    .replace(/\s*·?\s*Synced from flow_state\s*$/i, "")
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Extract clean title and completion marker from synced Google Calendar summaries.
 */
export function stripTitleSyncPrefix(rawSummary?: string): {
  title: string;
  completed: boolean;
} {
  const raw = (rawSummary ?? "").trim();
  if (!raw) return { title: "Untitled event", completed: false };
  if (raw.startsWith("✓ ")) {
    const clean = raw.slice(2).trim();
    return { title: clean || "Untitled event", completed: true };
  }
  if (raw.startsWith("⏱ ")) {
    const clean = raw.slice(2).trim();
    return { title: clean || "Untitled event", completed: false };
  }
  return { title: raw, completed: false };
}

/**
 * Format an RFC3339 dateTime string into wall-clock YYYY-MM-DD and HH:mm
 * inside the target IANA timeZone (safe even on UTC servers).
 */
export function formatWallClockInTimeZone(
  isoDateTime: string,
  timeZone: string
): { date: string; time: string; timestampMs: number } | null {
  const timestampMs = Date.parse(isoDateTime);
  if (!Number.isFinite(timestampMs)) {
    const naiveMatch = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(isoDateTime);
    if (naiveMatch) {
      return {
        date: naiveMatch[1],
        time: naiveMatch[2],
        timestampMs: 0,
      };
    }
    return null;
  }

  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(new Date(timestampMs));
    const lookup = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "";
    const year = lookup("year");
    const month = lookup("month");
    const day = lookup("day");
    const rawHour = lookup("hour");
    const hour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
    const minute = lookup("minute").padStart(2, "0");
    return {
      date: `${year}-${month}-${day}`,
      time: `${hour}:${minute}`,
      timestampMs,
    };
  } catch {
    const fallbackMatch = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(
      isoDateTime
    );
    if (fallbackMatch) {
      return {
        date: fallbackMatch[1],
        time: fallbackMatch[2],
        timestampMs,
      };
    }
    return null;
  }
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
      googleEventId: task.googleEventId,
      googleCalendarId: task.googleCalendarId,
      updatedAt: task.updatedAt,
      googleUpdatedAt: task.googleUpdatedAt,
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
          flowStateCategory: task.category ?? "personal",
          flowStateKind: "task",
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
      googleEventId: block.googleEventId,
      googleCalendarId: block.googleCalendarId,
      updatedAt: block.updatedAt,
      googleUpdatedAt: block.googleUpdatedAt,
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
          flowStateCategory: block.category,
          flowStateKind: "block",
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
            flowStateKind: "goal",
          },
        },
      });
    }
  }

  return events;
}

/**
 * Convert a raw Google Calendar v3 event into a normalized PulledGoogleEvent
 * for flow_state. Returns null for cancelled, non-event, or goal-mirror entries.
 */
export function normalizeGoogleEventToPulled(
  item: RawGoogleCalendarEvent,
  calendarId: string,
  timeZone: string
): PulledGoogleEvent | null {
  if (!item.id || item.status === "cancelled") return null;
  if (item.eventType === "workingLocation") return null;

  const selfDeclined = item.attendees?.some(
    (a) => a.self && a.responseStatus === "declined"
  );
  if (selfDeclined) return null;

  const privateProps = item.extendedProperties?.private;
  const flowStateId = privateProps?.flowStateId;
  if (flowStateId?.startsWith("goal:")) return null;

  const kind: "task" | "block" =
    privateProps?.flowStateKind === "task" || flowStateId?.startsWith("task:")
      ? "task"
      : "block";

  const { title, completed } = stripTitleSyncPrefix(item.summary);
  const category = parseCategory(privateProps?.flowStateCategory);
  const description = stripFlowStateDescriptionMetadata(item.description);
  const location = item.location?.trim() || undefined;
  const googleUpdatedAt = item.updated ?? new Date().toISOString();

  if (item.start?.date) {
    return {
      kind,
      flowStateId,
      googleEventId: item.id,
      googleCalendarId: calendarId,
      googleUpdatedAt,
      title,
      date: item.start.date,
      time: kind === "block" ? "00:00" : undefined,
      durationMinutes: undefined,
      allDay: true,
      location,
      description,
      category,
      completed,
    };
  }

  if (item.start?.dateTime) {
    const startWall = formatWallClockInTimeZone(item.start.dateTime, timeZone);
    if (!startWall) return null;

    let durationMinutes = kind === "task" ? 30 : 60;
    if (item.end?.dateTime) {
      const endMs = Date.parse(item.end.dateTime);
      if (Number.isFinite(endMs) && Number.isFinite(startWall.timestampMs)) {
        const diffMins = Math.round((endMs - startWall.timestampMs) / 60_000);
        if (diffMins > 0 && diffMins <= 1440) {
          durationMinutes = Math.max(15, diffMins);
        }
      }
    }

    return {
      kind,
      flowStateId,
      googleEventId: item.id,
      googleCalendarId: calendarId,
      googleUpdatedAt,
      title,
      date: startWall.date,
      time: startWall.time,
      durationMinutes,
      allDay: false,
      location,
      description,
      category,
      completed,
    };
  }

  return null;
}

/**
 * Compare normalized fields between a local event payload and a Google Calendar event
 * so unchanged events do not bounce between client and Google.
 */
export function eventsMatchInContent(
  local: GoogleCalendarEventInput,
  remote: RawGoogleCalendarEvent,
  timeZone: string
): boolean {
  const localTitle = stripTitleSyncPrefix(local.summary);
  const remoteTitle = stripTitleSyncPrefix(remote.summary);
  if (
    localTitle.title !== remoteTitle.title ||
    localTitle.completed !== remoteTitle.completed
  ) {
    return false;
  }

  const localLoc = (local.location ?? "").trim();
  const remoteLoc = (remote.location ?? "").trim();
  if (localLoc !== remoteLoc) return false;

  const localDesc = stripFlowStateDescriptionMetadata(local.description) ?? "";
  const remoteDesc = stripFlowStateDescriptionMetadata(remote.description) ?? "";
  if (localDesc !== remoteDesc) return false;

  const localIsAllDay = "date" in local.start;
  const remoteIsAllDay = Boolean(remote.start?.date && !remote.start?.dateTime);
  if (localIsAllDay !== remoteIsAllDay) return false;

  if (localIsAllDay && "date" in local.start) {
    const endDateLocal = "date" in local.end ? local.end.date : "";
    return (
      local.start.date === (remote.start?.date ?? "") &&
      endDateLocal === (remote.end?.date ?? "")
    );
  }

  if ("dateTime" in local.start && "dateTime" in local.end && remote.start?.dateTime) {
    const localStartWall = formatWallClockInTimeZone(
      local.start.dateTime,
      local.start.timeZone || timeZone
    );
    const remoteStartWall = formatWallClockInTimeZone(
      remote.start.dateTime,
      timeZone
    );
    if (
      !localStartWall ||
      !remoteStartWall ||
      localStartWall.date !== remoteStartWall.date ||
      localStartWall.time !== remoteStartWall.time
    ) {
      return false;
    }

    if (remote.end?.dateTime) {
      const localEndWall = formatWallClockInTimeZone(
        local.end.dateTime,
        local.end.timeZone || timeZone
      );
      const remoteEndWall = formatWallClockInTimeZone(
        remote.end.dateTime,
        timeZone
      );
      if (
        !localEndWall ||
        !remoteEndWall ||
        localEndWall.date !== remoteEndWall.date ||
        localEndWall.time !== remoteEndWall.time
      ) {
        return false;
      }
    }
    return true;
  }

  return false;
}

function makeImportedId(googleEventId: string): string {
  const safe = googleEventId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return `gcal-${safe || Date.now().toString(36)}`;
}

/**
 * Pure conflict-free reconciliation of Google Calendar sync results into flow_state tasks,
 * scheduleBlocks, and deletion tombstones.
 */
export function applyTwoWaySyncResponseToPlanner(
  current: Pick<
    PlannerDataPayload,
    "tasks" | "scheduleBlocks" | "deletedGoogleEvents"
  >,
  syncRes: TwoWaySyncResponsePayload
): {
  tasks: Task[];
  scheduleBlocks: ScheduleBlock[];
  deletedGoogleEvents: DeletedGoogleEventTombstone[];
  changed: boolean;
} {
  let changed = false;

  const bindingByFlowId = new Map<string, GoogleSyncIdBinding>();
  for (const b of syncRes.idBindings ?? []) {
    bindingByFlowId.set(b.flowStateId, b);
  }

  const removedFlowSet = new Set(syncRes.removedFlowStateIds ?? []);
  const removedGoogleSet = new Set(syncRes.removedGoogleEventIds ?? []);
  const ackSet = new Set(syncRes.acknowledgedDeletionKeys ?? []);

  let tasks: Task[] = (current.tasks ?? []).filter((t) => {
    const remove =
      removedFlowSet.has(`task:${t.id}`) ||
      (t.googleEventId ? removedGoogleSet.has(t.googleEventId) : false);
    if (remove) changed = true;
    return !remove;
  });

  let scheduleBlocks: ScheduleBlock[] = (current.scheduleBlocks ?? []).filter(
    (b) => {
      const remove =
        removedFlowSet.has(`block:${b.id}`) ||
        (b.googleEventId ? removedGoogleSet.has(b.googleEventId) : false);
      if (remove) changed = true;
      return !remove;
    }
  );

  // Bind returned Google Event IDs & updated timestamps to local items
  tasks = tasks.map((t) => {
    const binding = bindingByFlowId.get(`task:${t.id}`);
    if (!binding) return t;
    if (
      t.googleEventId === binding.googleEventId &&
      t.googleCalendarId === binding.googleCalendarId &&
      t.googleUpdatedAt === (binding.googleUpdatedAt ?? t.googleUpdatedAt)
    ) {
      return t;
    }
    changed = true;
    return {
      ...t,
      googleEventId: binding.googleEventId,
      googleCalendarId: binding.googleCalendarId,
      ...(binding.googleUpdatedAt
        ? { googleUpdatedAt: binding.googleUpdatedAt }
        : {}),
    };
  });

  scheduleBlocks = scheduleBlocks.map((b) => {
    const binding = bindingByFlowId.get(`block:${b.id}`);
    if (!binding) return b;
    if (
      b.googleEventId === binding.googleEventId &&
      b.googleCalendarId === binding.googleCalendarId &&
      b.googleUpdatedAt === (binding.googleUpdatedAt ?? b.googleUpdatedAt)
    ) {
      return b;
    }
    changed = true;
    return {
      ...b,
      googleEventId: binding.googleEventId,
      googleCalendarId: binding.googleCalendarId,
      ...(binding.googleUpdatedAt
        ? { googleUpdatedAt: binding.googleUpdatedAt }
        : {}),
    };
  });

  // Apply pulled creations and remote updates
  for (const pulled of syncRes.pulledEvents ?? []) {
    const taskIdFromFlow = pulled.flowStateId?.startsWith("task:")
      ? pulled.flowStateId.slice(5)
      : null;
    const blockIdFromFlow = pulled.flowStateId?.startsWith("block:")
      ? pulled.flowStateId.slice(6)
      : null;

    const taskIdx = tasks.findIndex(
      (t) =>
        (taskIdFromFlow && t.id === taskIdFromFlow) ||
        t.googleEventId === pulled.googleEventId
    );
    const blockIdx = scheduleBlocks.findIndex(
      (b) =>
        (blockIdFromFlow && b.id === blockIdFromFlow) ||
        b.googleEventId === pulled.googleEventId
    );

    if (taskIdx >= 0 || (pulled.kind === "task" && blockIdx < 0)) {
      if (taskIdx >= 0) {
        const prev = tasks[taskIdx];
        const nextTask: Task = {
          ...prev,
          title: pulled.title,
          date: pulled.date,
          time: pulled.allDay ? undefined : pulled.time,
          durationMinutes: pulled.allDay ? undefined : pulled.durationMinutes,
          location: pulled.location,
          description: pulled.description,
          category: pulled.category,
          completed: pulled.completed,
          googleEventId: pulled.googleEventId,
          googleCalendarId: pulled.googleCalendarId,
          googleUpdatedAt: pulled.googleUpdatedAt,
          updatedAt: pulled.googleUpdatedAt,
        };
        tasks = tasks.map((item, idx) => (idx === taskIdx ? nextTask : item));
        changed = true;
      } else {
        const newId = taskIdFromFlow || makeImportedId(pulled.googleEventId);
        tasks = [
          ...tasks,
          {
            id: newId,
            title: pulled.title,
            date: pulled.date,
            time: pulled.allDay ? undefined : pulled.time,
            durationMinutes: pulled.allDay ? undefined : pulled.durationMinutes,
            location: pulled.location,
            description: pulled.description,
            completed: pulled.completed,
            category: pulled.category,
            priority: 2,
            googleEventId: pulled.googleEventId,
            googleCalendarId: pulled.googleCalendarId,
            googleUpdatedAt: pulled.googleUpdatedAt,
            updatedAt: pulled.googleUpdatedAt,
          },
        ];
        changed = true;
      }
      continue;
    }

    if (blockIdx >= 0) {
      const prev = scheduleBlocks[blockIdx];
      const nextBlock: ScheduleBlock = {
        ...prev,
        title: pulled.title,
        date: pulled.date,
        time: pulled.allDay ? "00:00" : pulled.time ?? prev.time,
        durationMinutes: pulled.allDay ? undefined : pulled.durationMinutes,
        allDay: pulled.allDay,
        location: pulled.location,
        description: pulled.description,
        category: pulled.category,
        completed: pulled.completed,
        googleEventId: pulled.googleEventId,
        googleCalendarId: pulled.googleCalendarId,
        googleUpdatedAt: pulled.googleUpdatedAt,
        updatedAt: pulled.googleUpdatedAt,
      };
      scheduleBlocks = scheduleBlocks.map((item, idx) =>
        idx === blockIdx ? nextBlock : item
      );
      changed = true;
    } else {
      const newId = blockIdFromFlow || makeImportedId(pulled.googleEventId);
      scheduleBlocks = [
        ...scheduleBlocks,
        {
          id: newId,
          title: pulled.title,
          date: pulled.date,
          time: pulled.allDay ? "00:00" : pulled.time ?? "09:00",
          durationMinutes: pulled.allDay ? undefined : pulled.durationMinutes,
          allDay: pulled.allDay,
          location: pulled.location,
          description: pulled.description,
          category: pulled.category,
          completed: pulled.completed,
          googleEventId: pulled.googleEventId,
          googleCalendarId: pulled.googleCalendarId,
          googleUpdatedAt: pulled.googleUpdatedAt,
          updatedAt: pulled.googleUpdatedAt,
        },
      ];
      changed = true;
    }
  }

  scheduleBlocks = [...scheduleBlocks].sort((a, b) =>
    a.date !== b.date
      ? a.date.localeCompare(b.date)
      : a.time.localeCompare(b.time)
  );

  const prevTombstones = current.deletedGoogleEvents ?? [];
  const deletedGoogleEvents = prevTombstones.filter((d) => {
    const key = d.googleEventId || d.flowStateId || d.deletedAt;
    if (ackSet.has(key)) {
      changed = true;
      return false;
    }
    return true;
  });

  return {
    tasks,
    scheduleBlocks,
    deletedGoogleEvents,
    changed,
  };
}
