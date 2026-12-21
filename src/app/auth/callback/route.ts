import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function redirectToError(origin: string, reason: string) {
  const url = new URL("/forgot-password", origin);
  url.searchParams.set("error", "verification-failed");
  url.searchParams.set("reason", reason);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  // Only permit same-origin relative paths.
  const target = new URL(next, origin);
  const safeNext =
    target.origin === origin && next.startsWith("/") && !next.startsWith("//")
      ? target
      : new URL("/", origin);

  if (!code) {
    console.error("Supabase auth callback received no authorization code.");
    return redirectToError(origin, "missing-code");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      // Never log the authorization code or tokens.
      console.error("Supabase callback code exchange failed:", {
        message: error.message,
        code: error.code,
        status: error.status,
      });
      return redirectToError(origin, "code-exchange-failed");
    }

    const response = NextResponse.redirect(safeNext);
    response.cookies.set("password_recovery", "1", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60,
    });
    return response;
  } catch (error) {
    console.error("Unexpected Supabase callback error:", error);
    return redirectToError(origin, "callback-error");
  }
}
