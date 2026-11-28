# 0001. English code, Portuguese UI

- Status: accepted
- Date: 2026-11-28

## Context

The first version was written entirely in Portuguese: identifiers, tables, columns, comments and
commits. The product is Brazilian and the UI must stay in Portuguese, but the code base is meant
to grow and be worked on with AI assistants and possibly other developers.

## Decision

- All identifiers, file names, tables, columns and SQL functions are in English, following
  `docs/glossary.md`.
- UI text and user-visible URLs stay in Brazilian Portuguese.
- Commits, PRs and docs are in English.
- No code comments.
- The existing code and database are refactored now, in one planned effort (see roadmap), not
  gradually.

## Consequences

- One naming vocabulary everywhere, tied to the glossary.
- The refactor touches every file and needs a database migration with renames; it must be done
  in small, reviewable PRs and tested in demo mode and against a Supabase branch before
  production.
- Renaming tables and columns in production needs care with RLS policies, functions, triggers,
  storage policies and grants that reference the old names.
