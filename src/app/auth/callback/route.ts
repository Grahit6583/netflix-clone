
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);

    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/";

    // Allow only local paths, not external URLs.
    const safeNext = next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/";

    if (code) {
        const supabase = await createClient();

        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
            console.error("Supabase callback error:", error.message);

            return NextResponse.redirect(
                "http://192.168.29.45:3000/forgot-password?error=verification-failed"
            );
        }

        return NextResponse.redirect(
            `http://192.168.29.45:3000${safeNext}`
        );
    }

    return NextResponse.redirect(
        "http://192.168.29.45:3000/forgot-password?error=verification-failed"
    );
}
