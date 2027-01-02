import { NextRequest, NextResponse } from "next/server";
import { createJarvisRpcClient } from "@/lib/supabase/jarvisApi";
import { JarvisInboxKind } from "@/lib/supabase/jarvisBridge";

interface EnqueueRpcRow {
  id: string;
  created_at: string;
}

const ALLOWED_KINDS: ReadonlySet<JarvisInboxKind> = new Set([
  "task",
  "habit",
  "toggle_task",
  "toggle_habit",
]);

function validateInboxBody(raw: Record<string, unknown>):
  | {
      ok: true;
      kind: JarvisInboxKind;
      payload: Record<string, unknown>;
      source: string;
    }
  | { ok: false; error: string } {
  const rawKind = typeof raw.kind === "string" ? raw.kind.trim() : "";
  const kind: JarvisInboxKind = rawKind
    ? (rawKind as JarvisInboxKind)
    : "task";

  if (!ALLOWED_KINDS.has(kind)) {
    return {
      ok: false,
      error:
        "Invalid kind. Expected 'task', 'habit', 'toggle_task', or 'toggle_habit'.",
    };
  }

  const source =
    typeof raw.source === "string" && raw.source.trim()
      ? raw.source.trim().slice(0, 64)
      : "jarvis";

  if (kind === "task" || kind === "habit") {
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title || title.length > 300) {
      return {
        ok: false,
        error: "A non-empty 'title' (max 300 chars) is required.",
      };
    }

    const payload: Record<string, unknown> = { title };
    if (kind === "task") {
      if (typeof raw.date === "string") payload.date = raw.date.trim();
      if (typeof raw.dueDate === "string") payload.dueDate = raw.dueDate.trim();
      if (typeof raw.time === "string") payload.time = raw.time.trim();
      if (raw.priority !== undefined) payload.priority = raw.priority;
      if (typeof raw.projectId === "string") {
        payload.projectId = raw.projectId.trim();
      }
      if (typeof raw.topThree === "boolean") payload.topThree = raw.topThree;
    } else {
      if (typeof raw.targetLabel === "string") {
        payload.targetLabel = raw.targetLabel.trim().slice(0, 80);
      }
      if (typeof raw.colorToken === "string") {
        payload.colorToken = raw.colorToken.trim();
      }
    }

    return { ok: true, kind, payload, source };
  }

  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!id && !title) {
    return {
      ok: false,
      error: "Either 'id' or 'title' is required to toggle a task or habit.",
    };
  }

  const payload: Record<string, unknown> = {};
  if (id) payload.id = id;
  if (title) payload.title = title;
  if (typeof raw.completed === "boolean") payload.completed = raw.completed;
  if (kind === "toggle_habit" && typeof raw.date === "string") {
    payload.date = raw.date.trim();
  }

  return { ok: true, kind, payload, source };
}

/**
 * Token-authenticated endpoint for Jarvis to push tasks or habits into
 * flow_state's jarvis_inbox queue.
 */
export async function POST(req: NextRequest) {
  const ctx = createJarvisRpcClient(req);
  if (!ctx.ok) return ctx.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { ok: false, error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const validated = validateInboxBody(body as Record<string, unknown>);
  if (!validated.ok) {
    return NextResponse.json(
      { ok: false, error: validated.error },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await ctx.supabase
      .rpc("enqueue_jarvis_item_by_token", {
        p_token: ctx.token,
        p_kind: validated.kind,
        p_payload: validated.payload,
        p_source: validated.source,
      })
      .returns<EnqueueRpcRow[]>();

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Unable to queue Jarvis item." },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : null;
    if (!row) {
      return NextResponse.json(
        { ok: false, error: "Jarvis sync is disabled or token not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: row.id,
        kind: validated.kind,
        queuedAt: row.created_at,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Jarvis inbox service unavailable." },
      { status: 500 }
    );
  }
}
