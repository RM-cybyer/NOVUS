# Goals Components

Presentation components for the Goals module (`/metas`). Data arrives via `lib/goals/types.ts` contracts only - no fetching, no services, no persistence here.

- `goal-list.tsx`: header with active count, "Nueva meta" form toggle, status filter and the card grid.
- `goal-card.tsx`: one goal as a link card; also exports the shared status/priority metadata and value/date formatters.
- `goal-detail.tsx`: full record with status/priority controls, edit mode and progress entry. Changes live in component state until the real data layer lands.
- `goal-form.tsx`: create and edit form with inline Spanish validation (`aria-invalid` + `aria-describedby`).
- `progress-entry.tsx`: signed amount input that reports a delta; the detail view clamps at 0 and signals completion.
