# Goals Data Layer

Typed contracts (`types.ts`, final) and the local snapshot provider (`demo-data.ts`) for the Goals module.

- The UI depends only on the `Goal` shapes, `getGoals()` / `getGoal(id)` and the pure helpers `goalProgress` / `isGoalAtRisk`.
- Backend integration (Supabase) replaces the provider body keeping the signature - no UI changes required.
- Progress is always derived through `goalProgress`; never compute it inline or store a percentage.
- Never place UI components or provider SDK calls here.
