# Conventions

> Draft. Items marked **TO CONFIRM** are suggestions.

## Language

| What | Language |
| --- | --- |
| Identifiers (variables, functions, types, files, folders, tables, columns, SQL functions) | English |
| User-facing text (labels, messages, errors, emails, WhatsApp messages) | Brazilian Portuguese |
| User-visible URLs (`/painel`, `/cadastro`, `/login`) | Portuguese |
| Commit messages, PR descriptions, docs, ADRs | English |
| Code comments | none |

Names come from `docs/glossary.md`. If a concept is missing there, add it in the same PR.

## No comments

- Do not write comments in TypeScript, SQL or CSS.
- If code needs a comment, rename or extract a function until it does not.
- Non-obvious decisions ("why 3–7 s between messages?") go in a named constant
  (`MIN_DELAY_BETWEEN_MESSAGES_MS`), the commit message, or an ADR.
- **TO CONFIRM**: allow JSDoc on exported functions in `lib/domain`? Suggested: no.

## TypeScript

- `strict` on. No `any`; use `unknown` and narrow.
- Prefer `type` over `interface`.
- Named exports only, except where Next.js requires a default export (`page`, `layout`, ...).
- Files and folders in `kebab-case`: `barcode-reader.tsx`. Components in `PascalCase`, functions
  and variables in `camelCase`, constants in `UPPER_SNAKE_CASE`.
- Database rows are mapped to camelCase domain types in `lib/data`; snake_case never leaks into
  components.
- Supabase types are generated into `src/lib/supabase/database.types.ts` with `npm run db:types`
  (needs `npx supabase link`). Regenerate them in the same PR as every migration. All clients are
  typed with `Database`; `lib/data` must not cast rows by hand.
- Money is a number in reais; format only with `formatBRL()`.
- Dates are ISO strings `YYYY-MM-DD` for calendar dates; never `new Date()` for "today", use
  `todayBrazil()`.

## React and Next.js

- Server Components by default. Add `"use client"` only for state, effects, browser APIs.
- Keep client components small and leaf-level.
- Forms use Server Actions with `useActionState`; return `{ error?: string; ok?: string }`.
- `loading.tsx` for every route segment that queries the database.
- Before using any Next.js API, read the matching guide in `node_modules/next/dist/docs/`. This
  version differs from what you may know (e.g. `proxy.ts` instead of `middleware.ts`).

## Styling

- Tailwind only; no CSS modules, no inline `style` except for dynamic store colours.
- Design tokens (store colour, font, photo shape) are CSS variables set on the store root and
  consumed through Tailwind theme values in `globals.css`.
- Mobile first: write base classes for 375px, then `sm:`/`md:` for larger screens.
- Touch targets at least 44×44 px. Primary actions reachable with the thumb (bottom of screen).
- Every colour combination must pass WCAG AA contrast, including custom store colours.

## Database and migrations

- One migration per change: `supabase/migrations/<YYYYMMDDHHMMSS>_<short_name>.sql`.
- Never edit a migration that has been applied in production. Fix forward.
- Every new table: RLS enabled + policies in the same migration.
- Postgres functions: `security definer`, `set search_path = ''`, fully qualified names
  (`public.sales`), validate the caller's store.
- No manual SQL steps in the README: if production needs it, it goes in a migration.

## Errors

- Server Actions never throw to the client for expected failures; they return `{ error }`.
- Map database errors by constraint name in one place (`lib/errors.ts`) to Portuguese messages.
- Fallback message: "Não deu certo agora. Tente de novo."
- Log unexpected errors with `console.error` and a `[feature]` prefix.

## Tests

- Vitest for everything in `lib/domain`: installment schedule, commission, settlement,
  reminder selection, message templates, slug validation, formatting.
- Test files next to the code: `installments.ts` → `installments.test.ts`.
- When a SQL function implements a rule that also exists in TS (e.g. due dates), both must have
  the same test cases listed in the test file.
- Bug fix = failing test first, when the bug is in `lib/domain`.
- No end-to-end tests for now. **TO CONFIRM** later.

## Git and PRs

- Branch names and commit messages follow the "Branches e commits" section of `CLAUDE.md`:
  `type/short-description` branches and Conventional Commits in English
  (`test(installments): add schedule tests`).
- Every PR runs `.github/workflows/ci.yml` (lint, tests, build in demo mode). `main` is protected:
  it only accepts PRs with CI passing.
- One PR per task. The Vercel preview is tested on a phone before merging.
- PR description: what changed, why, how to test, screenshots for UI changes, migrations
  included (yes/no).
- Task branches start from `develop` and are rebased onto it (`npm run rebase:develop` runs the tests on every commit). `develop` is merged into `main` for each release.
