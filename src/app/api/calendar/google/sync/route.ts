import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { GCAL_TOKEN_COOKIE } from "@/app/auth/confirm/route";
import {
  eventsMatchInContent,
  GoogleCalendarEventInput,
  GoogleSyncDirection,
  GoogleSyncIdBinding,
  normalizeGoogleEventToPulled,
  PulledGoogleEvent,
  RawGoogleCalendarEvent,
  TwoWaySyncResponsePayload,
} from "@/lib/calendar/googleCalendarSync";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { DeletedGoogleEventTombstone } from "@/types/planner";

const GCAL_API = "https://www.googleapis.com/calendar/v3";

interface SyncRequestBody {
  events?: GoogleCalendarEventInput[];
  deletedEvents?: DeletedGoogleEventTombstone[];
  targetCalendar?: "primary" | "flow_state";
  direction?: GoogleSyncDirection;
  timeZone?: string;
}

interface GoogleCalendarListResponse {
  items?: Array<{ id: string; summary?: string; primary?: boolean }>;
}

interface GoogleEventsListResponse {
  items?: RawGoogleCalendarEvent[];
  nextPageToken?: string;
}

function unauthResponse(message: string) {
  const res = NextResponse.json(
    { needsReauth: true, error: message },
    { status: 401 }
  );
  res.cookies.delete(GCAL_TOKEN_COOKIE);
  return res;
}

async function resolveCalendarId(
  accessToken: string,
  target: "primary" | "flow_state"
): Promise<{ calendarId: string; status: number }> {
  if (target === "primary") {
    return { calendarId: "primary", status: 200 };
  }

  const listRes = await fetch(
    `${GCAL_API}/users/me/calendarList?minAccessRole=writer`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!listRes.ok) {
    return { calendarId: "primary", status: listRes.status };
  }

  const listJson = (await listRes.json()) as GoogleCalendarListResponse;
  const existing = listJson.items?.find(
    (c) => c.summary?.toLowerCase() === "flow_state"
  );
  if (existing) {
    return { calendarId: existing.id, status: 200 };
  }

  const createRes = await fetch(`${GCAL_API}/calendars`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      summary: "flow_state",
      description: "Tasks, time blocks, and milestones synced from flow_state",
    }),
  });

  if (!createRes.ok) {
    return { calendarId: "primary", status: createRes.status };
  }

  const created = (await createRes.json()) as { id: string };
  return { calendarId: created.id, status: 200 };
}

function computeSyncWindow(events: GoogleCalendarEventInput[]): {
  timeMin: string;
  timeMax: string;
} {
  const now = Date.now();
  let minMs = now - 30 * 86_400_000;
  let maxMs = now + 120 * 86_400_000;

  for (const ev of events) {
    const rawDate =
      "date" in ev.start ? ev.start.date : ev.start.dateTime.slice(0, 10);
    const ms = Date.parse(rawDate);
    if (!Number.isFinite(ms)) continue;
    if (ms - 2 * 86_400_000 < minMs) minMs = ms - 2 * 86_400_000;
    if (ms + 2 * 86_400_000 > maxMs) maxMs = ms + 2 * 86_400_000;
  }

  return {
    timeMin: new Date(minMs).toISOString(),
    timeMax: new Date(maxMs).toISOString(),
  };
}

async function fetchGoogleCalendarEvents(
  accessToken: string,
  calendarId: string,
  timeMin: string,
  timeMax: string
): Promise<{ items: RawGoogleCalendarEvent[]; status: number }> {
  const items: RawGoogleCalendarEvent[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 3; page++) {
    const params = new URLSearchParams({
      singleEvents: "true",
      showDeleted: "true",
      maxResults: "250",
      timeMin,
      timeMax,
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(
      `${GCAL_API}/calendars/${encodeURIComponent(
        calendarId
      )}/events?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      return { items, status: res.status };
    }

    const json = (await res.json()) as GoogleEventsListResponse;
    if (json.items?.length) {
      items.push(...json.items);
    }
    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }

  return { items, status: 200 };
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase auth is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    return NextResponse.json(
      { error: "Sign in to your flow_state account first." },
      { status: 401 }
    );
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(GCAL_TOKEN_COOKIE)?.value ?? "";
  const headerToken = req.headers.get("x-google-access-token")?.trim() ?? "";
  const accessToken = cookieToken || headerToken;

  if (!accessToken) {
    return unauthResponse(
      "Google Calendar permission is not active. Click Connect Google Calendar to authorize."
    );
  }

  let body: SyncRequestBody;
  try {
    body = (await req.json()) as SyncRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const events = Array.isArray(body.events) ? body.events.slice(0, 200) : [];
  const deletedEvents = Array.isArray(body.deletedEvents)
    ? body.deletedEvents.slice(0, 100)
    : [];
  const target = body.targetCalendar === "primary" ? "primary" : "flow_state";
  const direction: GoogleSyncDirection =
    body.direction === "push_only" || body.direction === "pull_only"
      ? body.direction
      : "two_way";
  const timeZone =
    typeof body.timeZone === "string" && body.timeZone.trim()
      ? body.timeZone.trim()
      : "UTC";

  const { calendarId, status } = await resolveCalendarId(accessToken, target);
  if (status === 401 || status === 403) {
    return unauthResponse(
      "Google Calendar token expired or missing calendar scope. Please reconnect Google."
    );
  }

  const { timeMin, timeMax } = computeSyncWindow(events);
  const remoteFetch = await fetchGoogleCalendarEvents(
    accessToken,
    calendarId,
    timeMin,
    timeMax
  );
  if (remoteFetch.status === 401 || remoteFetch.status === 403) {
    return unauthResponse(
      "Google Calendar access expired. Please reconnect Google."
    );
  }

  const liveByGoogleId = new Map<string, RawGoogleCalendarEvent>();
  const liveByFlowStateId = new Map<string, RawGoogleCalendarEvent>();
  const cancelledByGoogleId = new Map<string, RawGoogleCalendarEvent>();
  const cancelledByFlowStateId = new Map<string, RawGoogleCalendarEvent>();

  for (const item of remoteFetch.items) {
    const fid = item.extendedProperties?.private?.flowStateId;
    if (item.status === "cancelled") {
      cancelledByGoogleId.set(item.id, item);
      if (fid) cancelledByFlowStateId.set(fid, item);
    } else {
      liveByGoogleId.set(item.id, item);
      if (fid) liveByFlowStateId.set(fid, item);
    }
  }

  const idBindings: GoogleSyncIdBinding[] = [];
  const pulledEvents: PulledGoogleEvent[] = [];
  const removedFlowStateIds: string[] = [];
  const removedGoogleEventIds: string[] = [];
  const acknowledgedDeletionKeys: string[] = [];
  const deletedRemoteIds = new Set<string>();
  const matchedRemoteIds = new Set<string>();

  let created = 0;
  let updated = 0;
  let deletedRemote = 0;

  // 1. Propagate local deletions (flow_state -> Google Calendar)
  if (direction !== "pull_only" && deletedEvents.length > 0) {
    for (const del of deletedEvents) {
      const tombstoneKey =
        del.googleEventId || del.flowStateId || del.deletedAt;
      const targetGoogleId =
        del.googleEventId ||
        (del.flowStateId ? liveByFlowStateId.get(del.flowStateId)?.id : undefined);

      if (!targetGoogleId) {
        acknowledgedDeletionKeys.push(tombstoneKey);
        continue;
      }

      const delRes = await fetch(
        `${GCAL_API}/calendars/${encodeURIComponent(
          calendarId
        )}/events/${encodeURIComponent(targetGoogleId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (delRes.status === 401 || delRes.status === 403) {
        return unauthResponse(
          "Google Calendar access expired while syncing deletions. Please reconnect Google."
        );
      }

      if (delRes.ok || delRes.status === 404 || delRes.status === 410) {
        deletedRemote++;
        deletedRemoteIds.add(targetGoogleId);
        liveByGoogleId.delete(targetGoogleId);
        acknowledgedDeletionKeys.push(tombstoneKey);
      }
    }
  }

  // 2. Reconcile local flow_state events with Google Calendar events
  for (const ev of events) {
    const matchedLive =
      (ev.googleEventId ? liveByGoogleId.get(ev.googleEventId) : undefined) ??
      liveByFlowStateId.get(ev.flowStateId);

    const matchedCancelled =
      (ev.googleEventId
        ? cancelledByGoogleId.get(ev.googleEventId)
        : undefined) ?? cancelledByFlowStateId.get(ev.flowStateId);

    const localUpdatedMs = ev.updatedAt ? Date.parse(ev.updatedAt) : 0;

    if (!matchedLive && matchedCancelled) {
      const cancelledMs = matchedCancelled.updated
        ? Date.parse(matchedCancelled.updated)
        : 0;
      const wasSyncedBefore = Boolean(
        ev.googleEventId ||
          matchedCancelled.extendedProperties?.private?.flowStateId
      );
      if (
        direction !== "push_only" &&
        !ev.flowStateId.startsWith("goal:") &&
        wasSyncedBefore &&
        (cancelledMs === 0 || cancelledMs > localUpdatedMs)
      ) {
        removedFlowStateIds.push(ev.flowStateId);
        if (ev.googleEventId) removedGoogleEventIds.push(ev.googleEventId);
        continue;
      }
    }

    if (matchedLive) {
      matchedRemoteIds.add(matchedLive.id);

      if (
        ev.googleEventId !== matchedLive.id ||
        (matchedLive.updated && ev.googleUpdatedAt !== matchedLive.updated)
      ) {
        idBindings.push({
          flowStateId: ev.flowStateId,
          googleEventId: matchedLive.id,
          googleCalendarId: calendarId,
          googleUpdatedAt: matchedLive.updated,
        });
      }

      if (eventsMatchInContent(ev, matchedLive, timeZone)) {
        continue;
      }

      const remoteUpdatedMs = matchedLive.updated
        ? Date.parse(matchedLive.updated)
        : 0;
      const remoteWins =
        direction === "pull_only" ||
        (direction === "two_way" &&
          !ev.flowStateId.startsWith("goal:") &&
          remoteUpdatedMs > localUpdatedMs + 1500);

      if (remoteWins) {
        const pulled = normalizeGoogleEventToPulled(
          matchedLive,
          calendarId,
          timeZone
        );
        if (pulled) {
          pulledEvents.push({
            ...pulled,
            flowStateId: ev.flowStateId,
            kind: ev.flowStateId.startsWith("task:") ? "task" : "block",
          });
        }
        continue;
      }

      const patchPayload = {
        summary: ev.summary,
        description: ev.description,
        ...(ev.location ? { location: ev.location } : { location: "" }),
        start: ev.start,
        end: ev.end,
        extendedProperties: ev.extendedProperties,
      };
      const patchRes = await fetch(
        `${GCAL_API}/calendars/${encodeURIComponent(
          calendarId
        )}/events/${encodeURIComponent(matchedLive.id)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(patchPayload),
        }
      );
      if (patchRes.status === 401 || patchRes.status === 403) {
        return unauthResponse(
          "Google Calendar access expired. Please reconnect Google."
        );
      }
      if (patchRes.ok) {
        updated++;
        const patched = (await patchRes.json()) as {
          id: string;
          updated?: string;
        };
        idBindings.push({
          flowStateId: ev.flowStateId,
          googleEventId: patched.id,
          googleCalendarId: calendarId,
          googleUpdatedAt: patched.updated,
        });
      }
      continue;
    }

    // No matching live event on Google -> create remotely if pushing
    if (direction !== "pull_only") {
      const postPayload = {
        summary: ev.summary,
        description: ev.description,
        ...(ev.location ? { location: ev.location } : {}),
        start: ev.start,
        end: ev.end,
        extendedProperties: ev.extendedProperties,
      };
      const postRes = await fetch(
        `${GCAL_API}/calendars/${encodeURIComponent(calendarId)}/events`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(postPayload),
        }
      );
      if (postRes.status === 401 || postRes.status === 403) {
        return unauthResponse(
          "Google Calendar access expired. Please reconnect Google."
        );
      }
      if (postRes.ok) {
        created++;
        const inserted = (await postRes.json()) as {
          id: string;
          updated?: string;
        };
        matchedRemoteIds.add(inserted.id);
        idBindings.push({
          flowStateId: ev.flowStateId,
          googleEventId: inserted.id,
          googleCalendarId: calendarId,
          googleUpdatedAt: inserted.updated,
        });
      }
    }
  }

  // 3. Import new events created directly in Google Calendar (Google Calendar -> flow_state)
  if (direction !== "push_only") {
    const removedSet = new Set(removedFlowStateIds);
    for (const remote of remoteFetch.items) {
      if (remote.status === "cancelled") continue;
      if (matchedRemoteIds.has(remote.id)) continue;
      if (deletedRemoteIds.has(remote.id)) continue;

      const pulled = normalizeGoogleEventToPulled(remote, calendarId, timeZone);
      if (!pulled) continue;
      if (pulled.flowStateId && removedSet.has(pulled.flowStateId)) continue;

      pulledEvents.push(pulled);
    }
  }

  const responsePayload: TwoWaySyncResponsePayload = {
    ok: true,
    calendarId,
    created,
    updated,
    pulled: pulledEvents.length,
    deletedRemote,
    deletedLocal: removedFlowStateIds.length,
    idBindings,
    pulledEvents,
    removedFlowStateIds,
    removedGoogleEventIds,
    acknowledgedDeletionKeys,
    syncedAt: new Date().toISOString(),
  };

  return NextResponse.json(responsePayload);
}
