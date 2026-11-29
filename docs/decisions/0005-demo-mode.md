# 0005. Demo mode without Supabase

- Status: accepted
- Date: 2026-11-16

## Context

The app must be easy to show to prospective resellers and to run locally without setting up
Supabase.

## Decision

When `NEXT_PUBLIC_SUPABASE_URL` is empty or `NEXT_PUBLIC_DEMO=1`, the app uses an in-memory fake
Supabase client with a sample store. Login accepts any credentials; data resets on restart;
photo upload is disabled.

## Consequences

- Zero-setup demos and local development.
- Every new query or RPC must be supported by the fake client. This is a maintenance cost and a
  source of drift; keep the fake small and covered by the same domain tests.
