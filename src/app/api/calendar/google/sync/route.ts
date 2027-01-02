import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { GCAL_TOKEN_COOKIE } from "@/app/auth/confirm/route";
import { GoogleCalendarEventInput } from "@/lib/calendar/googleCalendarSync";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const GCAL_API = "https://www.googleapis.com/calendar/v3";

interface SyncRequestBody {
  events?: GoogleCalendarEventInput[];
  targetCalendar?: "primary" | "flow_state";
}

interface GoogleCalendarListResponse {
  items?: Array<{ id: string; summary?: string; primary?: boolean }>;
}

interface GoogleEventsListResponse {
  items?: Array<{
    id: string;
    extendedProperties?: { private?: Record<string, string> };
  }>;
}

async function resolveCalendarId(
  accessToken: string,
  target: "primary" | "flow_state"
): Promise<{ calendarId: string; status: number }> {
  if (target === "primary") {
    return { calendarId: "primary", status: 200 };
  }

  const listRes = await fetch(`${GCAL_API}/users/me/calendarList?minAccessRole=writer`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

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
    return NextResponse.json(
      {
        needsReauth: true,
        error:
          "Google Calendar permission is not active. Click Connect Google Calendar to authorize.",
      },
      { status: 401 }
    );
  }

  let body: SyncRequestBody;
  try {
    body = (await req.json()) as SyncRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const events = Array.isArray(body.events) ? body.events.slice(0, 120) : [];
  const target = body.targetCalendar === "primary" ? "primary" : "flow_state";

  const { calendarId, status } = await resolveCalendarId(accessToken, target);
  if (status === 401 || status === 403) {
    return NextResponse.json(
      {
        needsReauth: true,
        error:
          "Google Calendar token expired or missing calendar scope. Please reconnect Google.",
      },
      { status: 401 }
    );
  }

  // Fetch existing flow_state-tagged events so sync is idempotent
  const existingMap = new Map<string, string>();
  const existingRes = await fetch(
    `${GCAL_API}/calendars/${encodeURIComponent(
      calendarId
    )}/events?privateExtendedProperty=flowStateSource%3Dflow_state&maxResults=250`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (existingRes.status === 401 || existingRes.status === 403) {
    return NextResponse.json(
      {
        needsReauth: true,
        error: "Google Calendar access expired. Please reconnect Google.",
      },
      { status: 401 }
    );
  }

  if (existingRes.ok) {
    const existingJson = (await existingRes.json()) as GoogleEventsListResponse;
    for (const item of existingJson.items ?? []) {
      const fid = item.extendedProperties?.private?.flowStateId;
      if (fid) existingMap.set(fid, item.id);
    }
  }

  let created = 0;
  let updated = 0;

  for (const ev of events) {
    const existingId = existingMap.get(ev.flowStateId);
    const payload = {
      summary: ev.summary,
      description: ev.description,
      ...(ev.location ? { location: ev.location } : {}),
      start: ev.start,
      end: ev.end,
      extendedProperties: ev.extendedProperties,
    };

    if (existingId) {
      const patchRes = await fetch(
        `${GCAL_API}/calendars/${encodeURIComponent(
          calendarId
        )}/events/${encodeURIComponent(existingId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (patchRes.ok) updated++;
    } else {
      const postRes = await fetch(
        `${GCAL_API}/calendars/${encodeURIComponent(calendarId)}/events`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (postRes.ok) created++;
    }
  }

  return NextResponse.json({
    ok: true,
    calendarId,
    created,
    updated,
    syncedAt: new Date().toISOString(),
  });
}
