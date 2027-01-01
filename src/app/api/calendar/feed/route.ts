import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/lib/supabase/config";

interface CalendarFeedRpcRow {
  ics_content: string;
  updated_at: string;
}

/**
 * Public read-only iCalendar feed endpoint fetched automatically by macOS
 * Calendar.app (`webcal://.../api/calendar/feed?token=...`).
 * Guarded by an unguessable >=32-char random token + Supabase RPC.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() ?? "";

  if (!/^[a-f0-9A-Za-z_-]{32,128}$/.test(token)) {
    return NextResponse.json(
      { error: "Invalid calendar feed token." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Calendar cloud feed is not configured on this server." },
      { status: 503 }
    );
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase
      .rpc("get_calendar_feed_by_token", { p_token: token })
      .returns<CalendarFeedRpcRow[]>();

    if (error) {
      return NextResponse.json(
        { error: "Unable to read calendar feed." },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : null;
    if (!row || !row.ics_content) {
      return NextResponse.json(
        { error: "Calendar feed not found or disabled." },
        { status: 404 }
      );
    }

    return new NextResponse(row.ics_content, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="flow-state.ics"',
        "Cache-Control": "no-store, max-age=0",
        "Last-Modified": new Date(row.updated_at).toUTCString(),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Calendar feed service unavailable." },
      { status: 500 }
    );
  }
}
