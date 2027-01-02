import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/lib/supabase/config";

const TOKEN_PATTERN = /^[a-f0-9A-Za-z_-]{32,128}$/;

export function extractJarvisToken(req: NextRequest): string {
  const auth = req.headers.get("authorization") ?? "";
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(auth.trim());
  const headerToken = bearerMatch?.[1]?.trim() ?? "";
  const queryToken = req.nextUrl.searchParams.get("token")?.trim() ?? "";
  return headerToken || queryToken;
}

export function createJarvisRpcClient(
  req: NextRequest
):
  | { ok: true; token: string; supabase: SupabaseClient }
  | { ok: false; response: NextResponse } {
  const token = extractJarvisToken(req);
  if (!TOKEN_PATTERN.test(token)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error:
            "Missing or invalid Jarvis token. Pass Authorization: Bearer <token> or ?token=<token>.",
        },
        { status: 401 }
      ),
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Supabase is not configured on this server." },
        { status: 503 }
      ),
    };
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return { ok: true, token, supabase };
}
