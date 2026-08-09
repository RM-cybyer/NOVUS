import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

/** Routes reachable without a session. Everything else requires one. */
const PUBLIC_ROUTES = ["/entrar", "/crear-cuenta", "/recuperar", "/nueva-clave"];

/** Where a signed-in user is sent if they open an auth page. */
const SIGNED_IN_HOME = "/";

function isPublic(pathname: string): boolean {
  return (
    PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`)) ||
    pathname.startsWith("/auth/")
  );
}

export async function middleware(request: NextRequest) {
  // Without Supabase configured, every route stays open so the app is
  // still runnable from a fresh clone.
  if (!isSupabaseConfigured()) return NextResponse.next();

  let response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Refreshes an expiring token and rewrites the cookies. Must run before
  // any redirect decision, or a valid session can look expired.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && !isPublic(pathname)) {
    // An API caller cannot follow a redirect to a login page: fetch would
    // hand the caller an HTML document where it expected JSON or an event
    // stream, and the real cause -- no session -- would be invisible.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Necesitas iniciar sesión." }, { status: 401 });
    }

    const target = request.nextUrl.clone();
    target.pathname = "/entrar";
    // Remember where they were headed so the login can return them there
    // instead of dumping them on the home page.
    target.searchParams.set("siguiente", pathname);
    return NextResponse.redirect(target);
  }

  if (user && isPublic(pathname) && !pathname.startsWith("/auth/")) {
    const target = request.nextUrl.clone();
    target.pathname = SIGNED_IN_HOME;
    target.search = "";
    return NextResponse.redirect(target);
  }

  return response;
}

export const config = {
  matcher: [
    /* Everything except Next internals and static assets. Matching those
       would refresh the session on every image request. */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
  ],
};
