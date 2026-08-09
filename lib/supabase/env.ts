/** Supabase environment, read once and validated.

    Fails loudly at the first call rather than letting `undefined` reach
    the Supabase client, which would otherwise surface as an opaque
    network error much later. */

export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export function supabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ]
      .filter(Boolean)
      .join(", ");

    throw new Error(
      `Supabase is not configured. Missing: ${missing}. Copy .env.example to .env.local and fill it in.`,
    );
  }

  return { url, publishableKey };
}

/** Whether Supabase is configured, without throwing. Lets a surface
    degrade gracefully instead of crashing when env is absent. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
