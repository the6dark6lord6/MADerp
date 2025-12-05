# Dispatcher Console Progress

Date: 2025-11-14

## What was added
- `/dispatcher` route now renders the Dispatcher Console (desktop-first split view).
- Left column shows the active incident pipeline with live stats and quick selection.
- Right column reuses the Incident Conversation Card plus a dispatcher-specific composer tied to the shared feed.
- Console auto-refreshes every 30 seconds via `useDispatcherIncidents`.
- Dispatcher can now reassign an incident directly from the console (see new API + UI section).

## Key components
- `components/dispatcher/DispatcherConsole.tsx`: shell, pipeline list, stats.
- `components/dispatcher/DispatcherIncidentPanel.tsx`: detail view + feed + assignment controls (tech select + action button).
- `components/intervention/IncidentFeedComposer.tsx`: shared composer used by tech + dispatcher views.
- `lib/hooks/useDispatcherIncidents.ts`: polling hook for `/api/dispatcher/incidents`.
- `app/api/dispatcher/techs` + `lib/hooks/useDispatcherTechs.ts`: expose the active tech directory to the console.
- `app/api/dispatcher/incidents/[id]/assign`: server action to (re)assign a tech; logs a feed entry automatically.

## Next steps
1. Extend dispatcher controls to cover pool timer overrides + client visibility toggles.
2. Surface SLA/timer context inside the pipeline list without opening each card.
3. Add mobile layout for dispatch tablet usage (stack list/detail, persistent feed refresh indicator).
4. Once stable, reuse the same detail shell for the upcoming client view (read-only) with filtered feed entries.
