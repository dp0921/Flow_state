import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles email confirmation & magic-link token_hash exchanges cleanly.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = "/app";
  redirectTo.searchParams.delete("token_hash");
  redirectTo.searchParams.delete("type");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(redirectTo);
  }

  if (tokenHash && type) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });

      if (!error) {
        return NextResponse.redirect(redirectTo);
      }
    } catch {
      // Fall through to error flag below
    }
  }

  redirectTo.searchParams.set("authError", "confirmation_failed");
  return NextResponse.redirect(redirectTo);
}
