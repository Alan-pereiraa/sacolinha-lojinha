# Roadmap

> Draft. Order is a proposal; reorder as you like.

## Now: foundation

### 1. Test setup
- Add Vitest, `npm test` script, CI check on PRs (GitHub Actions: lint, build, test).

### 2. English refactor (ADR 0001) — done, except tests and generated types
Steps 2 to 5 were done on 2026-11-29 (migration `20261129000000_english_names.sql`, `lib/data`,
`lib/domain`, actions split per feature, demo client). Still open: Vitest for `lib/domain` (step 1),
generated Supabase types (step 3) and the README translation (step 6). Original plan:

1. **Extract domain rules** into `src/lib/domain` with tests, in English: installment schedule,
   commission, settlement totals, reminder message, slug validation, formatting.
2. **Database rename migration**: tables, columns, functions, triggers, policies, grants and
   check constraint values (`aberta` → `open`, `fiado` → `tab`, `cartao` → `card`, ...) per
   the glossary. Drop the old 4-parameter `finalizar_venda`. Run first on a Supabase branch.
3. **Data layer**: `src/lib/data/*` with camelCase types; generated Supabase types.
4. **Rename TypeScript**: files, folders, components, actions, types. Split
   `painel/actions.ts` per feature. Remove comments.
5. **Demo mode**: rename the fake client and sample data to match.
6. **Translate README** to English; keep a short Portuguese section for resellers if needed.

### 3. Configurable categories
Required by the "any consignment bag" scope: categories per store instead of the fixed lingerie
list, with sensible presets per segment (lingerie, clothing, cosmetics, semi-jewellery).

## Next

- Sales history with date filter.
- Remind the reseller (email or WhatsApp) 7 days before a bag's return deadline.
- Generate barcode labels for items that arrive without one.
- Block checkout of items from closed bags (UI and `finalize_sale`).
- Transfer a product from a closed bag to an open bag.
- Reopen a closed bag.
- Per-store maximum number of tab installments (1 to 12).
- Settlement note with the amount still receivable from tab sales.

## Later

- Plans and billing to offer Sacolinha to other resellers.
- Supplier company access (view settlements).
- End-to-end tests with Playwright on demo mode.
- Official WhatsApp Cloud API as an option.
