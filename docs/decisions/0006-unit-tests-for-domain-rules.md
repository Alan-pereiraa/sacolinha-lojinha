# 0006. Unit tests for domain rules only

- Status: accepted
- Date: 2026-11-28

## Context

The project has no automated tests. The most expensive bugs are in money and dates: commission,
settlement, installment schedules and reminders.

## Decision

Use Vitest for unit tests of pure functions in `src/lib/domain`. No component or end-to-end
tests for now.

## Consequences

- Business rules must be extracted into pure functions to be testable.
- UI regressions are caught only by manual testing on the Vercel preview.
- Revisit end-to-end tests (Playwright against demo mode) when the main flows stabilize.
