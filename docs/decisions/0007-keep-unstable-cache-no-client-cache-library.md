# 0007. Keep `unstable_cache`, no client cache library

- Status: accepted
- Date: 2026-12-01

## Context

The storefront caches Supabase queries with `unstable_cache`, tagged per store and invalidated
by dashboard actions with `updateTag`. Next.js 16 recommends Cache Components (`use cache`).
Supabase does not cache query results. Options considered:

- `use cache` with the default handler: stores entries in the memory of each server instance.
  On Vercel (serverless) entries are usually not shared between instances and are lost on
  deploy. Enabling `cacheComponents` also changes rendering rules for the whole app.
- `use cache: remote` with a Redis handler: shared, but needs Cache Components, a custom
  handler and an extra paid service.
- Redis (Upstash) by hand: shared, but tag invalidation must be written and maintained.
- TanStack Query: a browser-side cache; duplicates what Server Components, Server Actions and
  `staleTimes` already do, adds JavaScript on the phone and two caches to keep in sync.

## Decision

- Keep `unstable_cache` for storefront data during the English refactor (rename only).
- Do not adopt Cache Components now. Evaluate later on a Vercel preview with measurements.
- No Redis for now.
- No client-side data library by default. Use `useOptimistic` for instant feedback.

## Consequences

- Cache stays shared across instances and survives deploys on Vercel, with no new services.
- Uses an API Next.js marks as legacy; migration is optional and can be done later.
- If the app leaves Vercel, the Data Cache is not available and this decision must be revisited
  (Redis becomes the likely option).
