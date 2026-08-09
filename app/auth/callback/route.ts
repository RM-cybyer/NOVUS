import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Where Supabase sends the user after they click a link in their email —
    confirming a new account, or starting a password reset.

    The link carries a one-time code that is exchanged here for a session
    cookie. Without this route the link lands on a page with no session
    and the user is bounced straight back to sign-in. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("siguiente");

  // Only same-app paths, so a crafted link cannot bounce a freshly
  // authenticated user to another site.
  const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (!code) {
    return NextResponse.redirect(`${origin}/entrar?error=enlace-invalido`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // Expired or already used. Both mean: ask for a fresh link.
    return NextResponse.redirect(`${origin}/entrar?error=enlace-expirado`);
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
