# Finance Data Layer

Typed contracts (`types.ts`, final), real reads (`queries.ts`) and writes
(`actions.ts`) for the Financial Hub module.

- The UI depends only on the contract shapes, `getTransactions()` /
  `getCategories()` / `getOverview()` and the pure helpers `netFlow` /
  `savingsRate`.
- `amount` is always positive; direction lives in `kind`. The database
  enforces the same rule with a CHECK constraint.
- `Category.colorToken` is a token name (e.g. `--color-accent`), resolved
  by the UI through the token system - never a hex value.
- The overview is computed from the stored transactions for the current
  month, never hard-coded.
- Never place UI components here.
