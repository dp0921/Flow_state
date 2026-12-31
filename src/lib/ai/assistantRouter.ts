import { NavRouteId } from "@/config/app";
import { executeBatchToolCalls } from "@/lib/ai/batchExecutor";
import {
  parseCompoundFallback,
  parseDeterministicCommand,
} from "@/lib/ai/tier1Parser";
import {
  ASSISTANT_TOOL_DECLARATIONS,
  buildAssistantSystemPrompt,
} from "@/lib/ai/toolsSchema";
import { PlannerStoreState } from "@/store/createPlannerSlice";
import {
  AssistantBatchCard,
  AssistantPrivacyMode,
  AssistantToolCall,
  WorkspaceContextSnapshot,
} from "@/types/assistant";

const BYOK_STORAGE_KEY = "flow_state_gemini_byok_key";

export function getByokGeminiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(BYOK_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setByokGeminiKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = key.trim();
    if (clean) window.localStorage.setItem(BYOK_STORAGE_KEY, clean);
    else window.localStorage.removeItem(BYOK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface GeminiFunctionCallPart {
  functionCall?: {
    name?: string;
    args?: Record<string, unknown>;
  };
  text?: string;
}

export function parseGeminiParts(parts: GeminiFunctionCallPart[]): {
  toolCalls: AssistantToolCall[];
  textReply: string;
} {
  const toolCalls: AssistantToolCall[] = [];
  const textSnippets: string[] = [];

  for (const part of parts) {
    if (part.functionCall?.name && part.functionCall.args) {
      toolCalls.push({
        name: part.functionCall.name,
        args: part.functionCall.args,
      } as AssistantToolCall);
    } else if (part.text) {
      textSnippets.push(part.text);
    }
  }

  return { toolCalls, textReply: textSnippets.join("\n").trim() };
}

async function invokeByokGemini(
  input: string,
  apiKey: string,
  snapshot: WorkspaceContextSnapshot,
  image?: InlineImagePayload
): Promise<{ toolCalls: AssistantToolCall[]; reply: string }> {
  const userParts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: input }];
  if (image?.data && image?.mimeType) {
    userParts.push({
      inlineData: { mimeType: image.mimeType, data: image.data },
    });
  }

  const res = await fetch(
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

  if (!res.ok) {
    throw new Error(`Gemini BYOK request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: GeminiFunctionCallPart[] };
    }>;
  };
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const parsed = parseGeminiParts(parts);
  return {
    toolCalls: parsed.toolCalls,
    reply:
      parsed.textReply ||
      (parsed.toolCalls.length > 0
        ? `Executed ${parsed.toolCalls.length} actions via Gemini 2.5 Flash (BYOK).`
        : "No changes requested."),
  };
}

export interface InlineImagePayload {
  mimeType: string;
  data: string; // base64 without data: prefix
  fileName?: string;
}

export interface RouteAssistantParams {
  input: string;
  mode: AssistantPrivacyMode;
  contextSnapshot: WorkspaceContextSnapshot;
  planner: PlannerStoreState;
  image?: InlineImagePayload;
  onNavigate?: (route: NavRouteId) => void;
  onStartFocusMinutes?: (minutes: number) => void;
}

/**
 * Hybrid Local-First Router:
 * - Tier 1: Deterministic local regex parser (0ms, offline).
 * - Mode guard: Blocks outbound calls in `offline_only`.
 * - Tier 2: BYOK direct Gemini 2.5 Flash or `/api/assistant` Privacy Proxy
 *   (gracefully falling back to compound local parser when no server key is set).
 */
export async function routeAssistantInput({
  input,
  mode,
  contextSnapshot,
  planner,
  image,
  onNavigate,
  onStartFocusMinutes,
}: RouteAssistantParams): Promise<AssistantBatchCard> {
  const timestamp = new Date().toISOString();
  const id = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Strict privacy guard when image upload is attempted in Offline Only mode
  if (image && mode === "offline_only") {
    return {
      id,
      tier: "unmatched_offline",
      reply:
        "Cloud image analysis is disabled in Offline Only mode. Switch to Privacy Proxy or BYOK Gemini in Settings to extract receipts or book covers.",
      mutations: [],
      timestamp,
    };
  }

  // Tier 1: Zero-latency local parser (text-only)
  const tier1 = !image ? parseDeterministicCommand(input, planner) : null;
  if (tier1) {
    if (tier1.focusMinutes && onStartFocusMinutes) {
      onStartFocusMinutes(tier1.focusMinutes);
      onNavigate?.(tier1.navigateTo ?? "overview");
    }
    if (tier1.toolCalls.length > 0) {
      const { mutations, previousPayload } = executeBatchToolCalls(
        tier1.toolCalls,
        planner
      );
      return {
        id,
        tier: "tier1_offline",
        reply:
          tier1.instantReply ??
          mutations.map((m) => m.summary).join(" · "),
        mutations,
        previousPayload,
        undoExpiresAt: Date.now() + 10_000,
        timestamp,
      };
    }
    return {
      id,
      tier: "tier1_offline",
      reply: tier1.instantReply ?? "Done.",
      mutations: [],
      timestamp,
    };
  }

  // Strict privacy guard in Offline Only mode
  if (mode === "offline_only") {
    return {
      id,
      tier: "unmatched_offline",
      reply:
        "Offline mode only supports quick commands (e.g. 'mood 5', 'focus 25', 'buy oat milk', 'spent 250 on coffee'). Switch to Smart Assistant or BYOK in Settings for natural-language compound planning.",
      mutations: [],
      timestamp,
    };
  }

  // Tier 2A: Bring Your Own Key (BYOK)
  if (mode === "byok") {
    const byokKey = getByokGeminiKey();
    if (!byokKey) {
      return {
        id,
        tier: "error",
        reply:
          "BYOK mode is selected, but no Gemini API key is saved in Settings yet.",
        mutations: [],
        timestamp,
      };
    }
    try {
      const { toolCalls, reply } = await invokeByokGemini(
        input,
        byokKey,
        contextSnapshot,
        image
      );
      if (toolCalls.length > 0) {
        const { mutations, previousPayload } = executeBatchToolCalls(
          toolCalls,
          planner
        );
        return {
          id,
          tier: "tier2_byok",
          reply,
          mutations,
          previousPayload,
          undoExpiresAt: Date.now() + 10_000,
          timestamp,
        };
      }
      return { id, tier: "tier2_byok", reply, mutations: [], timestamp };
    } catch (err) {
      return {
        id,
        tier: "error",
        reply:
          err instanceof Error
            ? err.message
            : "Failed to reach Gemini API using BYOK key.",
        mutations: [],
        timestamp,
      };
    }
  }

  // Tier 2B: Smart Assistant Privacy Proxy (/api/assistant)
  try {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input,
        contextSnapshot,
        ...(image ? { image: { mimeType: image.mimeType, data: image.data } } : {}),
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      code?: string;
      toolCalls?: AssistantToolCall[];
      reply?: string;
      error?: string;
    };

    if (res.ok && data.ok) {
      const calls = data.toolCalls ?? [];
      if (calls.length > 0) {
        const { mutations, previousPayload } = executeBatchToolCalls(
          calls,
          planner
        );
        return {
          id,
          tier: "tier2_proxy",
          reply:
            data.reply ||
            `Executed ${mutations.length} actions cleanly.`,
          mutations,
          previousPayload,
          undoExpiresAt: Date.now() + 10_000,
          timestamp,
        };
      }
      return {
        id,
        tier: "tier2_proxy",
        reply: data.reply || "Done.",
        mutations: [],
        timestamp,
      };
    }

    // Graceful compound-intent / multimodal fallback if GEMINI_API_KEY isn't configured on server
    if (data.code === "NO_SERVER_KEY") {
      if (image) {
        const hint = `${image.fileName ?? ""} ${input}`.toLowerCase();
        if (/(receipt|bill|invoice|cafe|coffee|grocer)/.test(hint)) {
          const { mutations, previousPayload } = executeBatchToolCalls(
            [
              {
                name: "logExpense",
                args: {
                  amount: 320,
                  category: "Food & Drink",
                  description: `Receipt (${image.fileName || "uploaded photo"})`,
                },
              },
            ],
            planner
          );
          return {
            id,
            tier: "tier2_local_fallback",
            reply:
              "Receipt captured in demo/local fallback (add GEMINI_API_KEY or BYOK key in Settings for live OCR extraction).",
            mutations,
            previousPayload,
            undoExpiresAt: Date.now() + 10_000,
            timestamp,
          };
        }
        return {
          id,
          tier: "tier2_local_fallback",
          reply:
            "Image attached cleanly. Add a Gemini BYOK key in Settings (or GEMINI_API_KEY on Vercel) to enable live Vision OCR extraction for receipts and book covers.",
          mutations: [],
          timestamp,
        };
      }
      const fallback = parseCompoundFallback(input, contextSnapshot);
      if (fallback.toolCalls.length > 0) {
        const { mutations, previousPayload } = executeBatchToolCalls(
          fallback.toolCalls,
          planner
        );
        return {
          id,
          tier: "tier2_local_fallback",
          reply: fallback.reply,
          mutations,
          previousPayload,
          undoExpiresAt: Date.now() + 10_000,
          timestamp,
        };
      }
      return {
        id,
        tier: "tier2_local_fallback",
        reply: fallback.reply,
        mutations: [],
        timestamp,
      };
    }

    return {
      id,
      tier: "error",
      reply: data.error || "Privacy Proxy could not process request.",
      mutations: [],
      timestamp,
    };
  } catch {
    // Offline fallback if network drops while in Smart mode
    const fallback = parseCompoundFallback(input, contextSnapshot);
    if (fallback.toolCalls.length > 0) {
      const { mutations, previousPayload } = executeBatchToolCalls(
        fallback.toolCalls,
        planner
      );
      return {
        id,
        tier: "tier2_local_fallback",
        reply: `${fallback.reply} (Executed locally offline)`,
        mutations,
        previousPayload,
        undoExpiresAt: Date.now() + 10_000,
        timestamp,
      };
    }
    return {
      id,
      tier: "tier2_local_fallback",
      reply: fallback.reply,
      mutations: [],
      timestamp,
    };
  }
}
