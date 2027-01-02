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

export const GCAL_TOKEN_COOKIE = "fs_gcal_token";

function noStoreRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/**
 * Handles both email confirmation/magic-link token_hash exchanges AND
 * Google OAuth PKCE `?code=` callbacks (capturing Google Calendar provider_token).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = "/app";
  redirectTo.searchParams.delete("code");
  redirectTo.searchParams.delete("token_hash");
  redirectTo.searchParams.delete("type");

  if (!isSupabaseConfigured()) {
    return noStoreRedirect(redirectTo);
  }

  if (code) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const res = noStoreRedirect(redirectTo);
        const providerToken = data.session?.provider_token;
        if (providerToken) {
          res.cookies.set(GCAL_TOKEN_COOKIE, providerToken, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 3500,
          });
        }
        return res;
      }
    } catch {
      // Fall through to error flag below
    }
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
