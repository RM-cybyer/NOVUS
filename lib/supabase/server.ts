import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";
import type { Database } from "./database.types";

/** Supabase client for server components, route handlers and server
    actions. Reads and writes the session cookies.

    Create one per request. Do not hoist this into a module-level
    singleton: the cookie store belongs to a single request, and sharing
    it would leak one user's session into another's. */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = supabaseEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server components cannot set cookies. The middleware refreshes
          // the session on every request, so ignoring this is safe.
        }
      },
    },
  });
}

/** The signed-in user, or null.

    Uses `getUser()`, which validates the token with Supabase, rather than
    `getSession()`, which trusts whatever the cookie says. Never authorize
    anything on the strength of `getSession()` alone. */
export async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
