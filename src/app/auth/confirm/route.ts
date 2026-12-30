import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "email",
  "signup",
  "recovery",
  "invite",
  "email_change",
  "magiclink",
]);

function noStoreRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/**
 * Handles email confirmation & magic-link token_hash exchanges cleanly.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = "/app";
  redirectTo.searchParams.delete("token_hash");
  redirectTo.searchParams.delete("type");

  if (!isSupabaseConfigured()) {
    return noStoreRedirect(redirectTo);
  }

  if (tokenHash && type) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });

      if (!error) {
        return noStoreRedirect(redirectTo);
      }
    } catch {
      // Fall through to error flag below
    }
  }

  redirectTo.searchParams.set("authError", "confirmation_failed");
  return noStoreRedirect(redirectTo);
}
