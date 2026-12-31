import { NextRequest, NextResponse } from "next/server";
import { parseGeminiParts } from "@/lib/ai/assistantRouter";
import {
  ASSISTANT_TOOL_DECLARATIONS,
  buildAssistantSystemPrompt,
} from "@/lib/ai/toolsSchema";
import { WorkspaceContextSnapshot } from "@/types/assistant";

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = (ipHits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (prev.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, prev);
    return true;
  }
  prev.push(now);
  ipHits.set(ip, prev);
  return false;
}

function sanitizeSnapshot(raw: unknown): WorkspaceContextSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  // Strip any accidental PII keys before forwarding to Gemini
  const clean: Record<string, unknown> = {};
  const allowedKeys: Array<keyof WorkspaceContextSnapshot> = [
    "system_time",
    "selected_date",
    "today_metrics",
    "active_habits",
    "pending_tasks",
    "books",
    "projects",
    "budget",
    "active_route",
    "focused_entity",
  ];
  for (const key of allowedKeys) {
    if (obj[key] !== undefined) {
      clean[key] = obj[key];
    }
  }
  return clean as unknown as WorkspaceContextSnapshot;
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded. Try again in a minute." },
      { status: 429 }
    );
  }

  let body: {
    input?: unknown;
    contextSnapshot?: unknown;
    image?: { mimeType?: unknown; data?: unknown };
  };
  try {
    body = (await req.json()) as {
      input?: unknown;
      contextSnapshot?: unknown;
      image?: { mimeType?: unknown; data?: unknown };
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";
  const hasValidImage =
    body.image &&
    typeof body.image.mimeType === "string" &&
    body.image.mimeType.startsWith("image/") &&
    typeof body.image.data === "string" &&
    body.image.data.length > 0 &&
    body.image.data.length < 4_500_000;

  if ((!input && !hasValidImage) || input.length > 2000) {
    return NextResponse.json(
      {
        ok: false,
        error: "Input must be a non-empty prompt or valid image under 2000 characters.",
      },
      { status: 400 }
    );
  }

  const snapshot = sanitizeSnapshot(body.contextSnapshot);
  if (!snapshot) {
    return NextResponse.json(
      { ok: false, error: "Invalid workspace context snapshot." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Signal client cleanly to use local compound fallback with zero console errors
    return NextResponse.json({
      ok: false,
      code: "NO_SERVER_KEY",
    });
  }

  try {
    const userParts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text:
          input ||
          "Extract structured receipt expense or book details from this image and emit the appropriate tool call.",
      },
    ];
    if (hasValidImage && body.image) {
      userParts.push({
        inlineData: {
          mimeType: body.image.mimeType as string,
          data: body.image.data as string,
        },
      });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildAssistantSystemPrompt(snapshot) }],
          },
          contents: [{ role: "user", parts: userParts }],
          tools: [{ functionDeclarations: ASSISTANT_TOOL_DECLARATIONS }],
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json(
        { ok: false, error: `Upstream model error (${geminiRes.status}).` },
        { status: 502 }
      );
    }

    const json = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            functionCall?: { name?: string; args?: Record<string, unknown> };
            text?: string;
          }>;
        };
      }>;
    };

    const parts = json.candidates?.[0]?.content?.parts ?? [];
    const { toolCalls, textReply } = parseGeminiParts(parts);

    return NextResponse.json({
      ok: true,
      toolCalls,
      reply:
        textReply ||
        (toolCalls.length > 0
          ? `Executed ${toolCalls.length} structured action${
              toolCalls.length === 1 ? "" : "s"
            }.`
          : "All set."),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Privacy Proxy could not reach Gemini API." },
      { status: 502 }
    );
  }
}
