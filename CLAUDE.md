@AGENTS.md

# Sacolinha

Storefront and sales system for resellers who work with consignment bags. Each reseller gets a
white-label store, registers the items in the bag, sells by scanning barcodes, and at the end of
the cycle gets a ready-made settlement with the supplier company.

Read before working:

- `docs/product.md`: who it is for, what it does and does not do
- `docs/glossary.md`: business terms and their names in code (mandatory for naming)
- `docs/flows.md`: user flows and their business rules
- `docs/architecture.md`: layers, data flow, database, integrations
- `docs/conventions.md`: how code is written in this repository
- `docs/decisions/`: decisions already made; do not undo them without a new ADR
- `docs/roadmap.md`: what is next

## Commands

```bash
npm install
npm run dev          # http://localhost:3000, demo mode when NEXT_PUBLIC_SUPABASE_URL is empty
npm run lint
npm run build
npm test             # Vitest (see roadmap: not set up yet)
npx supabase db push # apply migrations to the linked project
```

## Non-negotiable rules

1. Code identifiers, file names, tables and columns are in English. User-facing text is in
   Brazilian Portuguese. Use the names from `docs/glossary.md`.
2. No comments in code. Make intent obvious through naming and small functions. The "why"
   goes in the commit message, the PR description or an ADR.
3. Commit messages, PR descriptions and docs are in English.
4. Every table has RLS enabled with policies scoped to `my_store_id()`. Never use the service
   role key in the app.
5. Anything that must be atomic (stock, sales, installments) is a Postgres function called via
   `rpc`, never a sequence of client queries.
6. Every Server Action validates input with zod and returns friendly Portuguese errors. Never
   show raw database errors to the user.
7. Mobile first: every screen must work on a phone with one hand. Test at 375px wide.
8. Demo mode must keep working. Any new data access needs a demo implementation.
9. Business rules that can be pure functions live in `src/lib` and have Vitest tests.
10. Work on a branch and open a PR. Never push directly to `main`.

## Definition of done

- `npm run lint`, `npm run build` and `npm test` pass
- Works in demo mode
- Checked on a phone-sized viewport
- New migration included when the schema changes, with RLS
- Docs updated when a flow, rule or decision changes
