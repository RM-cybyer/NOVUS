# Finance Components

Presentation components for the Financial Hub module (`/movimientos`). Data arrives via `lib/finance/types.ts` contracts only - no fetching, no services, no persistence here.

- `overview-summary.tsx`: the four headline figures (income, expenses, cash flow, savings rate) plus the `Sparkline` trend.
- `category-breakdown.tsx`: expense categories with totals, share bars and written percentages; `colorToken` resolved via `var()`.
- `transaction-list.tsx`: kind and category filters, date groups (newest first) and the recording form toggle.
- `transaction-row.tsx`: one transaction (icon + sign + colour for direction); also exports the shared money/date formatters.
- `transaction-form.tsx`: recording form with inline Spanish validation; category options always match the selected kind and reset when the kind changes.
