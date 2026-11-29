# 0004. Supabase with RLS and RPC for atomic writes

- Status: accepted
- Date: 2026-11-15

## Context

A small team needs auth, a relational database, file storage and multi-tenant isolation without
running servers.

## Decision

- Supabase for Postgres, Auth and Storage.
- Tenant isolation through Row Level Security on every table, keyed by `my_store_id()`.
- The app uses only the anon/publishable key.
- Operations that must be atomic or need to bypass RLS in a controlled way (finalizing a sale,
  creating the store on sign-up, reminder queries for cron) are Postgres functions.

## Consequences

- A bug in app code cannot leak another store's data as long as policies are right; policies
  must be reviewed in every migration.
- Some business logic lives in SQL and must stay consistent with TypeScript (e.g. installment
  dates).
