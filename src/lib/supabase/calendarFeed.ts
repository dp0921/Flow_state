import { SupabaseClient } from "@supabase/supabase-js";
import { buildIcsCalendar } from "@/lib/calendar/icsBuilder";
import { PlannerDataPayload } from "@/types/planner";

export interface CalendarFeedRecord {
  userId: string;
  feedToken: string;
  enabled: boolean;
  updatedAt: string;
}

interface CalendarFeedRow {
  user_id: string;
  feed_token: string;
  enabled: boolean;
  updated_at: string;
}

/** Generate an unguessable 48-char hex feed token using Web Crypto. */
export function generateCalendarFeedToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function fetchCalendarFeedSettings(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: CalendarFeedRecord | null; error: string | null }> {
  const { data, error } = await supabase
    .from("calendar_feeds")
    .select("user_id, feed_token, enabled, updated_at")
    .eq("user_id", userId)
    .maybeSingle<CalendarFeedRow>();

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

export async function upsertCalendarFeed(
  supabase: SupabaseClient,
  userId: string,
  payload: PlannerDataPayload,
  options: { enabled: boolean; feedToken?: string }
): Promise<{ data: CalendarFeedRecord | null; error: string | null }> {
  const token =
    options.feedToken && options.feedToken.length >= 32
      ? options.feedToken
      : generateCalendarFeedToken();
  const icsContent = options.enabled ? buildIcsCalendar(payload) : "";
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("calendar_feeds")
    .upsert(
      {
        user_id: userId,
        feed_token: token,
        ics_content: icsContent,
        enabled: options.enabled,
        updated_at: now,
      },
      { onConflict: "user_id" }
    )
    .select("user_id, feed_token, enabled, updated_at")
    .single<CalendarFeedRow>();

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
