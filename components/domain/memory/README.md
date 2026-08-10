# Memory Surface Components

Presentation for `/memoria`. Data arrives from `listMemories` on the page; writes go only through `lib/memory/actions.ts` (`forgetMemory`, `updateMemory`). No component here queries the database.

- `memory-list.tsx`: kind filters, recency groups (esta semana / este mes / antes) and the empty-filter state.
- `memory-filters.tsx`: chips for the four kinds plus "todas", each with its count — zero-count kinds stay visible.
- `memory-item.tsx`: one row — read view with provenance and two-step delete, or the inline edit form.
- `memory-edit-form.tsx`: content + kind; validates against `EXTRACTION_LIMITS.maxContentLength`; Escape cancels and restores the original.

The engine under `lib/memory/` (except adding actions) is owned elsewhere and must not be imported for writes beyond the actions file.
