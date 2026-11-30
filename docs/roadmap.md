# Roadmap

## Done

- English refactor (ADR 0001): migration `20261129000000_english_names.sql`, `lib/data`, `lib/domain`,
  actions per feature, demo client.
- Configurable categories per store, with presets per segment (migration `20261127000000_qualquer_revenda.sql`).

## v1: first usable version

Goal: real resellers run a whole bag cycle (receive, register, sell, tab, close, settle) on their
phones, in production, without losing data and without asking for help. No billing yet.

Each task is a GitHub issue with the same number (task 8 = issue #8, label `v1`) and gets its own branch. Size: S (hours), M (a day), L (several days).

### Phase 1: safety net

| # | Task | Size | Done when |
| --- | --- | --- | --- |
| 1 | Add Vitest and `npm test`; test `lib/domain` (installment schedule, settlement, reminder message, sizes, segments, slugify, palette contrast) | M | Tests pass and cover every exported function of `lib/domain` |
| 2 | GitHub Actions on PRs: lint, build, test; protect `main` | S | A failing PR cannot be merged |
| 3 | Generate Supabase types (`supabase gen types`) and use them in `lib/data` | M | No hand-written row casts left in `lib/data` |

### Phase 2: production

| # | Task | Size | Done when |
| --- | --- | --- | --- |
| 4 | Run all migrations on a Supabase branch, smoke test, then on production | M | `/status` is green in production |
| 5 | Production Supabase settings: auth redirect URLs, email templates, `cron_hash` in `private.config` | S | Sign-up, e-mail confirmation and password reset work end to end |
| 6 | Vercel: env vars, domain, `NEXT_PUBLIC_SITE_URL`; replace the hardcoded `sacolinha.app/` in the dashboard and sign-up with the configured domain | S | Links in the UI, e-mails and WhatsApp messages use the real domain |
| 7 | Error monitoring for Server Actions and the cron route | S | An unexpected error in production reaches the owner |

### Phase 3: rules already decided (see `docs/flows.md`)

| # | Task | Size | Done when |
| --- | --- | --- | --- |
| 8 | Block checkout of items from closed bags (`finalize_sale` + message offering transfer) | S | A closed-bag barcode cannot be sold |
| 9 | Transfer a product from a closed bag to an open bag (Postgres function) | M | Flow 5a works, including settlement of both bags |
| 10 | Reopen a closed bag | S | Flow 5 reopen rules work |
| 11 | Settlement note with the amount still receivable from tab sales | S | Note shown on the settlement and on print |
| 12 | Per-store maximum number of tab installments (1 to 12) | S | Setting in Caderninho; checkout and `finalize_sale` respect it |

### Phase 4: gaps that block daily use

| # | Task | Size | Done when |
| --- | --- | --- | --- |
| 13 | Cancel a sale: restore stock, remove installments, recompute totals (Postgres function) | M | A wrong sale can be undone from the dashboard |
| 14 | Sales history with date filter and totals per payment method | M | Any past sale can be found and opened |
| 15 | Checkout search by product name, for labels that do not scan | S | A product can be sold without its barcode |
| 16 | Return deadline warning: banner on the dashboard 7 days before `return_by` | S | Bags close to the deadline are highlighted |

### Phase 5: launch

| # | Task | Size | Done when |
| --- | --- | --- | --- |
| 17 | Terms of use and privacy policy pages, linked from sign-up (LGPD) | S | The sign-up checkbox links to real pages |
| 18 | Delete account and export my data (LGPD) | M | A reseller can do both from the dashboard |
| 19 | Web app manifest so the dashboard can be installed on the phone home screen | S | "Add to home screen" opens the dashboard full screen |
| 20 | Acceptance test on real phones (Android and iPhone): one full bag cycle in production | M | Checklist in `docs/flows.md` passes on both |

WhatsApp through the Evolution API (automatic reminders and broadcasts) is optional for v1: the
"Abrir no WhatsApp" links work without a server. Setting it up on a VPS with HTTPS can happen in
parallel.

### Open decisions before or during v1

- Squash merge into `main`? (`docs/conventions.md`)
- Allow transferring a product to an open bag of a different supplier? (flow 5a)
- One login per store, or several? (`docs/product.md`)
- Business model and success metrics (`docs/product.md`); not needed to launch v1 for free.

## After v1

- Plans and billing to offer Sacolinha to other resellers.
- Remind the reseller by WhatsApp or e-mail before a bag's return deadline.
- Generate barcode labels for items that arrive without one.
- Supplier company access (view settlements).
- End-to-end tests with Playwright on demo mode.
- Official WhatsApp Cloud API as an option.
- Translate the README to English.
