import { SupabaseClient } from "@supabase/supabase-js";
import { guessCategory } from "@/lib/assistant";
import { toLocalDateKey } from "@/lib/date";
import { PlannerStoreState } from "@/store/createPlannerSlice";
import { DailyHabitLog, Habit, PlannerDataPayload, Task } from "@/types/planner";

function generateCalendarFeedToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type JarvisInboxKind = "task" | "habit" | "toggle_task" | "toggle_habit";

export interface JarvisFeedRecord {
  userId: string;
  feedToken: string;
  enabled: boolean;
  updatedAt: string;
}

export interface JarvisInboxItem {
  id: string;
  userId: string;
  kind: JarvisInboxKind;
  payload: Record<string, unknown>;
  source: string;
  processedAt: string | null;
  createdAt: string;
}

interface JarvisFeedRow {
  user_id: string;
  feed_token: string;
  enabled: boolean;
  updated_at: string;
}

interface JarvisInboxRow {
  id: string;
  user_id: string;
  kind: JarvisInboxKind;
  payload: Record<string, unknown> | null;
  source: string;
  processed_at: string | null;
  created_at: string;
}

const VALID_HABIT_COLORS = [
  "--habit-tile-1",
  "--habit-tile-2",
  "--habit-tile-3",
  "--habit-tile-4",
  "--habit-tile-5",
  "--habit-tile-6",
] as const;

export function generateJarvisToken(): string {
  return generateCalendarFeedToken();
}

export async function fetchJarvisFeedSettings(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: JarvisFeedRecord | null; error: string | null }> {
  const { data, error } = await supabase
    .from("jarvis_feeds")
    .select("user_id, feed_token, enabled, updated_at")
    .eq("user_id", userId)
    .maybeSingle<JarvisFeedRow>();

  if (error) {
    return { data: null, error: error.message };
  }
  if (!data) {
    return { data: null, error: null };
  }

  return {
    data: {
      userId: data.user_id,
      feedToken: data.feed_token,
      enabled: Boolean(data.enabled),
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

/**
 * Push ONLY tasks, habits, and habitLogs to the opt-in Jarvis feed table so
 * external interfaces stay live even when planner_backups uses E2EE.
 */
export async function upsertJarvisFeed(
  supabase: SupabaseClient,
  userId: string,
  payload: Pick<PlannerDataPayload, "tasks" | "habits" | "habitLogs">,
  options: { enabled: boolean; feedToken?: string }
): Promise<{ data: JarvisFeedRecord | null; error: string | null }> {
  const token =
    options.feedToken && options.feedToken.length >= 32
      ? options.feedToken
      : generateJarvisToken();
  const now = new Date().toISOString();

  const tasks: Task[] = options.enabled ? payload.tasks ?? [] : [];
  const habits: Habit[] = options.enabled ? payload.habits ?? [] : [];
  const habitLogs: DailyHabitLog[] = options.enabled
    ? payload.habitLogs ?? []
    : [];

  const { data, error } = await supabase
    .from("jarvis_feeds")
    .upsert(
      {
        user_id: userId,
        feed_token: token,
        enabled: options.enabled,
        tasks,
        habits,
        habit_logs: habitLogs,
        updated_at: now,
      },
      { onConflict: "user_id" }
    )
    .select("user_id, feed_token, enabled, updated_at")
    .single<JarvisFeedRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return {
    data: {
      userId: data.user_id,
      feedToken: data.feed_token,
      enabled: Boolean(data.enabled),
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function fetchPendingJarvisInbox(
  supabase: SupabaseClient,
  userId: string
): Promise<{ items: JarvisInboxItem[]; error: string | null }> {
  const { data, error } = await supabase
    .from("jarvis_inbox")
    .select("id, user_id, kind, payload, source, processed_at, created_at")
    .eq("user_id", userId)
    .is("processed_at", null)
    .order("created_at", { ascending: true })
    .limit(100)
    .returns<JarvisInboxRow[]>();

  if (error) {
    return { items: [], error: error.message };
  }

  const items: JarvisInboxItem[] = (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    payload:
      row.payload && typeof row.payload === "object" ? row.payload : {},
    source: row.source,
    processedAt: row.processed_at,
    createdAt: row.created_at,
  }));

  return { items, error: null };
}

export async function markJarvisInboxProcessed(
  supabase: SupabaseClient,
  userId: string,
  ids: string[]
): Promise<{ error: string | null }> {
  if (ids.length === 0) return { error: null };
  const { error } = await supabase
    .from("jarvis_inbox")
    .update({ processed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .in("id", ids);

  return { error: error ? error.message : null };
}

function normalizePriority(raw: unknown): 1 | 2 | 3 {
  if (raw === 1 || raw === "1" || raw === "high") return 1;
  if (raw === 3 || raw === "3" || raw === "low") return 3;
  return 2;
}

function normalizeDateKey(raw: unknown, fallback: string): string {
  if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

function normalizeTime(raw: unknown): string | undefined {
  if (typeof raw === "string" && /^\d{2}:\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  return undefined;
}

function normalizeHabitColor(raw: unknown, existingCount: number): string {
  if (
    typeof raw === "string" &&
    (VALID_HABIT_COLORS as readonly string[]).includes(raw.trim())
  ) {
    return raw.trim();
  }
  return VALID_HABIT_COLORS[existingCount % VALID_HABIT_COLORS.length];
}

/**
 * Apply queued Jarvis items onto the active Zustand planner store.
 * Returns the IDs of items that were handled (including skipped invalid items)
 * so they are marked processed in jarvis_inbox.
 */
export function applyJarvisInboxItems(
  items: JarvisInboxItem[],
  planner: PlannerStoreState
): { appliedCount: number; processedIds: string[] } {
  const processedIds: string[] = [];
  let appliedCount = 0;
  const todayKey = toLocalDateKey(new Date());

  for (const item of items) {
    const p = item.payload;
    processedIds.push(item.id);

    if (item.kind === "task") {
      const title = typeof p.title === "string" ? p.title.trim() : "";
      if (!title) continue;

      const date = normalizeDateKey(
        p.date ?? p.dueDate,
        planner.selectedDate || todayKey
      );
      const time = normalizeTime(p.time);
      const priority = normalizePriority(p.priority);
      const projectId =
        typeof p.projectId === "string" && p.projectId.trim()
          ? p.projectId.trim()
          : undefined;
      const topThree = typeof p.topThree === "boolean" ? p.topThree : undefined;

      planner.addTask({
        title,
        date,
        time,
        completed: false,
        priority,
        projectId,
        topThree,
        category: guessCategory(title),
      });
      appliedCount += 1;
      continue;
    }

    if (item.kind === "habit") {
      const title = typeof p.title === "string" ? p.title.trim() : "";
      if (!title) continue;

      const duplicate = planner.habits.some(
        (h) => !h.archived && h.title.trim().toLowerCase() === title.toLowerCase()
      );
      if (duplicate) continue;

      const targetLabel =
        typeof p.targetLabel === "string" && p.targetLabel.trim()
          ? p.targetLabel.trim()
          : "Daily";
      const colorToken = normalizeHabitColor(
        p.colorToken,
        planner.habits.length
      );

      planner.addHabit({
        title,
        targetLabel,
        colorToken,
      });
      appliedCount += 1;
      continue;
    }

    if (item.kind === "toggle_task") {
      const id = typeof p.id === "string" ? p.id.trim() : "";
      const title = typeof p.title === "string" ? p.title.trim().toLowerCase() : "";
      const match =
        (id ? planner.tasks.find((t) => t.id === id) : undefined) ??
        (title
          ? planner.tasks.find((t) => t.title.trim().toLowerCase() === title)
          : undefined);
      if (!match) continue;

      const desired =
        typeof p.completed === "boolean" ? p.completed : !match.completed;
      if (match.completed !== desired) {
        planner.toggleTask(match.id);
        appliedCount += 1;
      }
      continue;
    }

    if (item.kind === "toggle_habit") {
      const id = typeof p.id === "string" ? p.id.trim() : "";
      const title = typeof p.title === "string" ? p.title.trim().toLowerCase() : "";
      const date = normalizeDateKey(
        p.date ?? p.targetDate,
        planner.selectedDate || todayKey
      );
      const match =
        (id ? planner.habits.find((h) => h.id === id) : undefined) ??
        (title
          ? planner.habits.find(
              (h) => !h.archived && h.title.trim().toLowerCase() === title
            )
          : undefined);
      if (!match) continue;

      const log = planner.habitLogs.find((l) => l.date === date);
      const isDone = log?.completedHabitIds.includes(match.id) ?? false;
      const desired = typeof p.completed === "boolean" ? p.completed : !isDone;
      if (isDone !== desired) {
        planner.toggleHabitForDate(match.id, date);
        appliedCount += 1;
      }
    }
  }

  return { appliedCount, processedIds };
}
