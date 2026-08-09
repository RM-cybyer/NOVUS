# TASK-03 — Settings module

**Assigned to:** Cursor
**Branch:** `task/03-settings`
**Status:** unblocked. Authentication landed; the tables exist.
**Read first:** `.ai/tasks/ONBOARDING.md`, then `AGENTS.md`, then this file.

## What changed since this task was written

Authentication is live and the database is provisioned. This is the first
task that reads and writes **real data** rather than a local provider,
because the tables it needs already exist and their policies are verified.

Two tables back this surface, and their columns are the contract:

```
profiles        id, name, focus, created_at, updated_at
user_settings   user_id, ai_tone, ai_language, proactive_suggestions,
                use_finances, use_goals, use_agenda, use_memory,
                created_at, updated_at
```

`ai_tone` is constrained to `'directo' | 'equilibrado' | 'detallado'`.
Both rows are created automatically when an account is created, so a
signed-in user always has exactly one of each. You never insert them.

`profiles.focus` is the one-line "what I'm working on" that the assistant
already injects into its system prompt. Editing it changes what Novus
knows about the user immediately — worth saying in the UI.

The four `use_*` flags gate what the assistant may read. They are already
enforced server-side in `lib/context/user-context.ts`: turning one off
stops that data reaching the model. You are building the control, not the
enforcement.

## How to talk to the database

Follow the existing pattern; do not invent a second one.

- Server components read through `createClient()` from
  `@/lib/supabase/server`. Read `lib/context/user-context.ts` first: it is
  the reference for how a query is written here.
- Writes go through a server action in `lib/settings/actions.ts`, marked
  `"use server"`. Follow the shape of `lib/auth/actions.ts`: zod
  validation, a typed result object, no thrown errors reaching the UI.
- **Never filter by `user_id` yourself.** Row level security scopes every
  query to the signed-in user. A filter you add is a filter that can be
  wrong; the absence of one cannot be.
- A client component never queries the database directly.

## Files you may create or modify

```
app/ajustes/page.tsx                                  (replace: currently a placeholder)
lib/settings/types.ts                                 (create)
lib/settings/queries.ts                               (create)
lib/settings/actions.ts                               (create)
lib/settings/README.md                                (create)
components/domain/settings/settings-nav.tsx           (create)
components/domain/settings/profile-section.tsx        (create)
components/domain/settings/ai-preferences-section.tsx (create)
components/domain/settings/privacy-section.tsx        (create)
components/domain/settings/memory-section.tsx         (create)
components/domain/settings/api-keys-section.tsx       (create)
components/domain/settings/README.md                  (create)
```

Nothing else. In particular do not touch `lib/supabase/*`,
`lib/context/user-context.ts`, `lib/auth/*`, `middleware.ts`, or anything
under `lib/chat/`.

## What to build

Four sections that persist, and one that does not.

### Profile — persists
Name and focus, both editable. Email is read from the session and shown
but not editable. Saving writes to `profiles`.

### AI preferences — persists
Tone (`directo` / `equilibrado` / `detallado`), language, and whether the
assistant may suggest actions unprompted. Writes to `user_settings`.

Model selection does **not** belong here: the AI Router is out of scope.

### Privacy — persists
The four `use_*` flags as individual toggles. Copy must state the
consequence plainly, e.g. "Novus dejará de usar tus finanzas para
responderte", not "Habilitar finanzas".

### Memory — reads only
List what the assistant remembers, newest first, from the `memories`
table: its `kind`, its `content`, and when it was created.

`memories.source_message_id` records which message produced an entry.
Where it is present, show that the memory came from a conversation. The
product rule is that memory is transparent — the user should be able to
tell why an entry exists. Deleting is out of scope for this task.

The table will be empty until the Memory Engine lands. Build the empty
state as a real state, not an afterthought: it is what the user sees
today.

### API keys — display only, no storage

Read this twice.

- **Never render a stored key in full.** Masked only: `nvapi-••••3f2a`,
  at most the last four characters.
- **Never log a key**, never put one in a URL, never in `localStorage`.
- A key input is `type="password"` with `autocomplete="off"`.
- **Do not build a save.** There is no secure place to put a user-supplied
  key yet. Render the section against seeded masked values and omit the
  save control. A fake save that appears to store a secret is worse than
  no section at all.

If any requirement here seems to conflict with these rules, stop and
report rather than resolving it yourself.

## Interaction

Saving is explicit per section, not a global save button: a user who
changes one toggle should not be made to hunt for a save at the bottom of
the page. Show that a change was saved; do not leave them guessing.

Every toggle needs an accessible name and a state readable without
colour.

## Acceptance criteria

1. `/ajustes` renders all five sections for the signed-in user.
2. Profile name and focus save and survive a reload.
3. Tone, language and proactive suggestions save and survive a reload.
4. The four privacy toggles save and survive a reload.
5. The memory section lists entries, and shows a real empty state while
   the table is empty.
6. API keys appear masked; no full key exists in the DOM, the source or
   the console, and there is no save control.
7. No query filters by `user_id`.
8. In-page navigation moves between sections and shows which is active.
9. Every control is keyboard operable with a visible focus ring, and its
   state is readable without colour.
10. Layout works at 375 px and 1280 px.
11. UI copy in Spanish with correct accents; code and comments English.

## Verification required

```bash
pnpm run typecheck
pnpm run lint
pnpm run build
```

Paste the real output. Then `pnpm dev`, create an account if you do not
have one, open `http://localhost:3000/ajustes` and confirm, listing what
you actually did:

- each of the four persisting sections: change it, reload, confirm it held
- the memory section's empty state
- **inspect the DOM and confirm no full API key is present**
- every control reachable and operable by keyboard alone
- the 375 px viewport

Reloading is the test that matters. A value that changes on screen but
does not survive a reload has not been saved.

## Out of scope

Authentication flows, storing API keys, deleting memories, model
selection, billing, account deletion, and any change to the chat, the AI
layer, the dashboard or the Supabase clients.
