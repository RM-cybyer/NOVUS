# Settings Data Layer

Contracts (`types.ts`), server-side reads (`queries.ts`) and server actions (`actions.ts`) for the Settings module. This is the first module reading and writing real data: the `profiles`, `user_settings` and `memories` tables.

- Reads go through `createClient()` from `@/lib/supabase/server` in `queries.ts`; the page consumes one `SettingsSnapshot`.
- Writes go through the `"use server"` actions, one per section, following the `lib/auth/actions.ts` shape: zod validation, typed result, no thrown errors reaching the UI.
- **No query or update filters by `user_id`.** Row level security scopes everything to the signed-in user; a filter you add is a filter that can be wrong.
- A client component never touches the database; it only calls the actions.
- API keys have no read or write here on purpose: there is no secure place to store a user-supplied key yet.
