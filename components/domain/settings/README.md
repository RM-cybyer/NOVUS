# Settings Components

Presentation components for the Settings module (`/ajustes`). Data arrives from `lib/settings/queries.ts` through the page; writes go only through the `lib/settings/actions.ts` server actions. No component here queries the database.

- `settings-nav.tsx`: in-page anchor navigation with a scroll-spy for the active section.
- `profile-section.tsx`: name and focus (persist to `profiles`); email shown from the session, not editable.
- `ai-preferences-section.tsx`: tone, language and proactive suggestions (persist to `user_settings`).
- `privacy-section.tsx`: the four `use_*` flags with consequence-first copy (persist to `user_settings`). The enforcement lives server-side in `lib/context/user-context.ts`; this is only the control.
- `memory-section.tsx`: read-only list of what the assistant remembers, with origin, plus a real empty state.
- `api-keys-section.tsx`: display only, seeded masked values, deliberately no input and no save — there is no secure key storage yet.

Each persisting section owns its explicit save button and shows the result inline.
