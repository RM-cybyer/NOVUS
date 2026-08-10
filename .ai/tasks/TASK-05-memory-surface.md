# TASK-05 — Memory surface

**Assigned to:** Cursor
**Branch:** `task/05-memory-surface`
**Status:** ready
**Read first:** `.ai/tasks/ONBOARDING.md`, then `AGENTS.md`, then this file.

## Ownership handover — read this first

`components/domain/memory/*` and `app/memoria/page.tsx` were written by
Claude Code in the previous commit. **Ownership moves to you for this
task.** You may modify them freely.

This is an exception to the usual rule that you only create files. It is
explicit because Claude Code has moved on to the dashboard and is not
touching these files. Do not extend the exception to anything else.

The engine itself — `lib/memory/engine.ts`, `extraction.ts`,
`repository.ts`, `types.ts` — stays with Claude Code and is **off
limits**, except that you may add functions to `lib/memory/actions.ts`
following the pattern already there.

## Context

The Memory Engine now learns from conversations automatically: after each
exchange it extracts durable facts and stores them, with provenance
pointing at the message that produced them.

The surface at `/memoria` shows those memories and lets the user delete
them. The original product promise, still written in the route it
replaced, was:

> Cada recuerdo será visible, editable y borrable — y siempre sabrás por
> qué existe.

Visible, deletable and traceable are done. **Editable is not.** That is
the gap you are closing, plus making a long list usable.

## Why editing matters here

Novus writes these entries on its own, from what it inferred you meant.
It will sometimes get the wording subtly wrong — close enough to keep,
wrong enough to matter, because the assistant reads them back into every
future conversation.

Deleting is the wrong remedy for "almost right". Editing is.

## Scope

1. **Edit a memory** — its content and its kind.
2. **Filter by kind** — dato, preferencia, decision, meta.
3. **Group by recency** so a long list stays navigable.
4. **Count by kind**, so the user can see the shape of what Novus knows.

## Files you may create or modify

```
app/memoria/page.tsx                              (modify: handover)
components/domain/memory/memory-list.tsx          (modify: handover)
components/domain/memory/memory-item.tsx          (create, if you split the row out)
components/domain/memory/memory-filters.tsx       (create)
components/domain/memory/memory-edit-form.tsx     (create)
components/domain/memory/README.md                (create)
lib/memory/actions.ts                             (modify: add the update action only)
```

Nothing else. `lib/memory/repository.ts` is off limits even though the
update needs persistence — see below.

## The one thing you need that does not exist

There is no update function in the repository, and you may not add one to
`lib/memory/repository.ts`.

Write the update inside your new server action in `lib/memory/actions.ts`,
following the shape of `forgetMemory` already in that file: create the
client, run the query, revalidate, return a typed result.

Per `AGENTS.md`: row level security is the boundary, and the write names
the primary key because PostgREST rejects an `UPDATE` with no `WHERE`.
So: `.eq("id", id)`, then `.select("id")` to confirm a row was actually
touched, and return an error when none was rather than reporting success.

Validate before writing. Content is required and capped at **240
characters** — that ceiling is `EXTRACTION_LIMITS.maxContentLength` in
`lib/memory/types.ts`; import it rather than repeating the number. Kind
must be one of the four in `MEMORY_KINDS`.

## What to build

### Editing
Inline in the row, not a separate page. A memory is one sentence; sending
the user elsewhere to change five words is a detour.

- Edit reveals a textarea holding the current content, plus a kind
  selector, with save and cancel.
- Cancel restores the original text; it does not leave a half-edited
  value on screen.
- Saving shows that it saved. Failing shows why, inline, in Spanish.
- The textarea gets focus when editing opens.

### Filters
Chips for the four kinds plus "todas", each with its count. The active
filter must be visibly active and there must be a way back to "todas".

Do not hide a kind whose count is zero: an empty category is information
about what Novus has not learned yet.

### Grouping
Group the list by when each memory was learned: **esta semana**, **este
mes**, **antes**. Skip a group with nothing in it.

### Counts
The page header already reports a total. Extend it so the user can see
the breakdown without counting rows themselves.

## Preserve what is already there

Do not lose these while refactoring:

- The provenance link back to the source conversation, and the "Sin
  conversación de origen" fallback where there is none.
- Delete with its confirmation step. Deleting a memory on one click is
  how a user loses something they wanted.
- The empty state, which is what a new user sees and is therefore not an
  afterthought.

## Acceptance criteria

1. A memory's content and kind can be edited, and the change survives a
   reload.
2. Cancel restores the original text.
3. Saving over 240 characters is rejected inline, in Spanish, before any
   write.
4. A failed save says so; it never reports success on a write that
   touched no row.
5. Filtering by each kind works, counts are correct, and zero-count kinds
   are still shown.
6. Groups render in order and empty groups are skipped.
7. Provenance links, the delete confirmation and the empty state all
   still work.
8. No query filters by `user_id`; the update names the primary key.
9. Keyboard: edit, save, cancel, filters and delete all reachable with a
   visible focus ring. Escape cancels an open edit.
10. Layout works at 375 px and 1280 px.
11. UI copy in Spanish with correct accents; code and comments English.

## Verification required

```bash
pnpm run typecheck
pnpm run lint
pnpm run build
```

Paste the real output. Then `pnpm dev` with a signed-in account.

**The table starts empty.** To get memories to work with, either have a
real conversation at `/` — the engine writes entries automatically — or
insert rows directly through the Supabase dashboard. Say which you did.

Then confirm, listing what you actually exercised:

- edit a memory, reload, confirm it held
- cancel an edit and confirm the original text returned
- paste over 240 characters and confirm it is refused before saving
- each filter, and the counts against what is on screen
- the grouping boundaries
- a provenance link, and a memory without one
- delete, including the confirmation step
- the empty state, by filtering to a kind with nothing in it
- keyboard only, including Escape to cancel
- 375 px

## Out of scope

The extraction engine, the chat, the dashboard, the Supabase clients,
creating a memory by hand, bulk delete, undo, and any change to
`lib/memory/repository.ts`, `engine.ts`, `extraction.ts` or `types.ts`.
