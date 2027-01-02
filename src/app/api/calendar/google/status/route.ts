import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { GCAL_TOKEN_COOKIE } from "@/app/auth/confirm/route";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      connected: false,
      hasGoogleIdentity: false,
      email: null,
    });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return NextResponse.json({
        connected: false,
        hasGoogleIdentity: false,
        email: null,
      });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(GCAL_TOKEN_COOKIE)?.value ?? "";
    const hasGoogleIdentity = Boolean(
      data.user.identities?.some((id) => id.provider === "google") ||
        data.user.app_metadata?.provider === "google"
    );

    return NextResponse.json({
      connected: Boolean(token),
      hasGoogleIdentity,
      email: data.user.email ?? null,
    });
  } catch {
    return NextResponse.json({
      connected: false,
      hasGoogleIdentity: false,
      email: null,
    });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(GCAL_TOKEN_COOKIE);
  return res;
}
