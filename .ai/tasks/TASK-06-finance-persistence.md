# TASK-06 — Financial Hub persistence

**Assigned to:** Cursor
**Branch:** `task/06-finance-persistence`
**Status:** ready. Blocking for the demo.
**Read first:** `.ai/tasks/ONBOARDING.md`, then `AGENTS.md`, then this file.

## Context

You found this one. `/movimientos` renders a surface built against
`lib/finance/demo-data.ts` and writes nothing, while the dashboard and
the chat read the real tables. Creating a movement says it will appear
"cuando conectemos tu cuenta", and the account is already connected.

That seam was always meant to be closed by me, and I never closed it.
Goals is now done, so **`/metas` is your working template**: same
pattern, same file names, same conventions. This task is that pattern
applied to finance.

## Read the template first

Before writing anything, read these four. They are the answer to almost
every question this task will raise:

```
lib/goals/queries.ts                       reads
lib/goals/actions.ts                       writes
components/domain/goals/goal-list.tsx      create through a server action
components/domain/goals/goal-detail.tsx    mutate, then router.refresh()
```

Three decisions in there that you should carry over deliberately:

- **Local state never mirrors a mutation.** After a write the component
  calls `router.refresh()` and re-renders from the row. Mirroring shows
  a value the database might have rejected, and drifts from the panel
  and the chat, which read the same row.
- **Derived values are computed from the row as it is now**, not from
  what the client believed it was, so two open tabs cannot overwrite
  each other with a stale number.
- **Every write revalidates `/panel` too**, not only its own page.

## Already done for you

A new account is seeded with **10 categories** at signup — 3 income, 7
expense — by the database trigger. You do not need a category-creation
flow, and the form always has something to select. Their `color_token`
values are design tokens, never hex.

## Files you may create or modify

```
lib/finance/queries.ts                                  (create)
lib/finance/actions.ts                                  (create)
lib/finance/demo-data.ts                                (delete)
lib/finance/README.md                                   (modify)
app/movimientos/page.tsx                                (modify)
components/domain/finance/transaction-list.tsx          (modify)
components/domain/finance/transaction-form.tsx          (modify)
```

Nothing else. `lib/finance/types.ts` stays final, and do not touch
`lib/dashboard/*` — see the note on `getOverview` below.

## What to build

### `lib/finance/queries.ts`

Keep the signatures the surface already calls, so the UI does not change:

```ts
export async function getTransactions(): Promise<Transaction[]>
export async function getCategories(): Promise<Category[]>
export async function getOverview(): Promise<FinanceOverview>
```

- Transactions for the current month, newest first.
- `amount` arrives from Postgres as a string; `Number()` it, as
  `rowToGoal` does.
- **`getOverview` computes from the transactions.** Use `netFlow` and
  `savingsRate` from `lib/finance/types.ts` rather than recomputing —
  you flagged exactly this in my dashboard code, and the same rule
  applies here.
- `byCategory` share is relative to the largest category, since that is
  what drives the bar widths.

There is a second implementation of this computation inside
`lib/dashboard/queries.ts`. **Leave it alone.** Once yours lands I will
delete mine and point the dashboard at yours, so there is one. Do not do
it yourself — the dashboard is not in your file list.

### `lib/finance/actions.ts`

```ts
export async function createTransaction(input: CreateTransactionInput): Promise<TransactionResult>
```

Validate server-side with zod, mirroring the four rules the form
enforces. A client check is a courtesy; a server check is the rule.

| Rule | Message |
|---|---|
| Amount > 0 | "El monto tiene que ser mayor que cero" |
| Description required | "Describe el movimiento" |
| Category required | "Elige una categoría" |
| Date not in the future | "No puedes registrar un movimiento futuro" |

`amount` is always positive; direction lives in `kind`. The database
rejects a negative amount and rejects a category whose kind does not
match, so a mistake here fails loudly rather than corrupting data.

Revalidate `/movimientos` and `/panel`.

### Wiring the surface

- `app/movimientos/page.tsx` reads from `queries.ts`.
- `transaction-list.tsx`: the create goes through the server action.
  **Delete the "cuando conectemos tu cuenta" confirmation** and replace
  it with the truth — "Movimiento registrado." — plus an inline error
  when the write fails.
- `transaction-form.tsx`: accept a `pending` prop and disable submit
  while the action runs, exactly as `goal-form.tsx` now does. Without it
  a slow save invites a second click and records the movement twice.

Then delete `lib/finance/demo-data.ts`.

## Acceptance criteria

1. `/movimientos` reads real rows; a fresh account shows an empty state
   and its 10 seeded categories in the form.
2. A recorded movement persists across a reload.
3. It appears in the dashboard's finance card without a manual refresh.
4. The overview figures are computed from the stored rows.
5. All four validation rules fire server-side, with the exact messages.
6. Submitting twice quickly records one movement, not two.
7. No confirmation claims anything the app did not do.
8. No query filters by `user_id`; writes name the primary key.
9. `lib/finance/demo-data.ts` is gone and nothing imports it.
10. Layout still works at 375 px and 1280 px; keyboard reachable.
11. UI copy in Spanish with correct accents; code and comments English.

## Verification required

```bash
pnpm run typecheck
pnpm run lint
pnpm run build
```

Paste the real output. Then `pnpm dev` with a **real account against the
hosted project** — ask for `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` if they are still not in your
environment. Local Docker has already produced one false alarm on this
project; this task is not worth a second.

Confirm, listing what you actually exercised:

- record a movement, reload, confirm it held
- open `/panel` and confirm the finance card moved
- each validation rule
- double-click submit and confirm only one row exists
- the empty state on a fresh account
- 375 px

## Out of scope

Editing or deleting transactions, creating or editing categories,
budgets, recurring movements, date-range selection, the dashboard, the
chat, the AI layer, and any change to `lib/finance/types.ts`.
