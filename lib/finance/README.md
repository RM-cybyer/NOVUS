# Finance Data Layer

Typed contracts (`types.ts`, final) and the local snapshot provider (`demo-data.ts`) for the Financial Hub module.

- The UI depends only on the contract shapes, `getTransactions()` / `getCategories()` / `getOverview()` and the pure helpers `netFlow` / `savingsRate`.
- Backend integration (Supabase) replaces the provider bodies keeping the signatures - no UI changes required.
- `amount` is always positive; direction lives in `kind`. The database enforces the same rule with a CHECK constraint.
- `Category.colorToken` is a token name (e.g. `--color-accent`), resolved by the UI through the token system - never a hex value.
- The overview is computed from the seeded transactions, never hard-coded.
- Never place UI components or provider SDK calls here.
