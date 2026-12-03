# Architecture

> Describes the architecture the code follows. Where today's code still differs, the difference is
> listed under "Current gaps".

## Overview

```mermaid
flowchart LR
  subgraph Browser
    SF[Storefront pages]
    DB[Dashboard pages]
    CAM[Barcode reader]
  end
  subgraph Vercel
    RSC[Server Components]
    SA[Server Actions]
    RH[Route Handlers: auth confirm, cron]
    PX[proxy.ts: session refresh + /painel guard]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[(Postgres + RLS)]
    ST[Storage: photos bucket]
  end
  EVO[Evolution API on a VPS]
  WA[WhatsApp]

  SF --> RSC
  DB --> RSC
  DB --> SA
  CAM --> SA
  RSC --> PG
  SA --> PG
  SA --> ST
  SA --> EVO
  RH --> PG
  RH --> EVO
  EVO --> WA
  PX --> AUTH
```

## Stack

| Part | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, Turbopack) — read `node_modules/next/dist/docs/` before using any API |
| UI | React 19, Tailwind CSS 4 |
| Validation | zod 4 |
| Database, auth, files | Supabase (Postgres + RLS, Auth, Storage) |
| Barcode | `barcode-detector` (native API, ZXing WASM fallback) |
| WhatsApp | Evolution API v2, self-hosted |
| Hosting | Vercel (region `gru1`), Vercel Cron |
| Tests | Vitest |

## Folder structure

```
src/
  app/                     routes only: page, layout, loading, route handlers, actions
    (auth)/                sign in, sign up wizard, forgot password
    [slug]/                public storefront
    painel/                reseller dashboard (URL stays Portuguese)
      <feature>/
        page.tsx           Server Component: loads data, renders
        actions.ts         Server Actions of this feature
        *.tsx              client components used only by this feature
    api/cron/              scheduled jobs
  components/              components shared by more than one feature
  lib/
    domain/                pure business rules, no I/O, 100% unit tested
    data/                  data access functions (Supabase queries), one file per entity
    supabase/              clients: server, browser, public (anon), proxy; browser photo upload
    demo/                  in-memory fake Supabase client used in demo mode
    whatsapp/              `index.ts` picks the Evolution API client or the demo fake
    types.ts               domain types in camelCase (Store, Bag, Product, Sale, Installment…)
    errors.ts              database error → Portuguese message
    cache-tags.ts          storefront cache tags
    config.ts              environment variables and demo-mode detection
  proxy.ts
supabase/
  migrations/              one SQL file per change, never edit an applied migration
  templates/               auth email templates
```

## Layers and rules

1. **Pages (Server Components)** load data through `lib/data` and pass plain objects to client
   components. They never call `supabase` directly.
2. **Client components** handle interaction only. They call Server Actions; they never import
   `lib/data` or server clients.
3. **Server Actions** are the only write path from the UI. Each one:
   1. validates input with a zod schema,
   2. gets the session and store with `getMyStore()` (redirects to login if missing),
   3. calls `lib/data` or an RPC,
   4. maps errors to a friendly Portuguese message,
   5. invalidates caches (`updateTag` for storefront tags, `revalidatePath` for the dashboard),
   6. returns `{ error }` or `{ ok, ... }`, or redirects.
4. **`lib/domain`** holds pure functions: installment schedule, commission, settlement totals,
   reminder selection, message templates, formatting. No Supabase, no Next.js imports.
5. **Postgres functions** hold every operation that must be atomic or that needs elevated rights
   (sale finalization, sign-up trigger, reminder queries). They are `security definer` with
   `set search_path = ''` and check `my_store_id()` themselves.
6. **Route Handlers** only for things that are not UI actions: auth email callbacks and cron.

## Data flow

```mermaid
sequenceDiagram
  participant UI as Client component
  participant SA as Server Action (app/painel/<feature>/actions.ts)
  participant RSC as Page (Server Component)
  participant D as lib/data
  participant DOM as lib/domain
  participant SB as Supabase (Postgres + RLS)

  RSC->>D: getMyStore(), listOpenBags(), …
  D->>SB: select … (snake_case)
  SB-->>D: rows
  D-->>RSC: camelCase objects
  RSC->>DOM: totals, statuses, labels
  RSC-->>UI: plain props
  UI->>SA: form / call
  SA->>SA: zod validation
  SA->>D: saveProduct(), finalizeSale(), …
  D->>SB: insert / update / rpc
  SA->>SA: friendlyError(), updateTag(), revalidatePath()
  SA-->>UI: { error } | { ok } | redirect
```

How Supabase is queried:

- `lib/data/*` is the only place that calls `supabase.from(...)` or `supabase.rpc(...)`. Each function creates
  the client it needs:
  - `createClient()` from `lib/supabase/server` for the signed-in reseller (cookies, RLS as the user);
  - `createPublicClient()` from `lib/supabase/public` for the storefront and the cron job (anon key, no
    cookies, so results can be cached with `unstable_cache`);
  - `createClient()` from `lib/supabase/client` only for photo uploads from the browser.
- Rows come back in `snake_case` and are converted with `toCamel` (`lib/data/rows.ts`) or a small mapper.
  Nested relations (`bags(suppliers(name))`) are flattened in the same file.
- Writes return `{ error: string | null }` with the raw database message; actions turn it into Portuguese with
  `friendlyError` (`lib/errors.ts`).
- `getMyStore()` is wrapped in React `cache`, so a page and its layout share one auth check and one store query
  per request.
- In demo mode every client factory returns the fake in `lib/demo/client.ts`, which understands the same table
  names, filters, relations and RPCs.

## Data model

```mermaid
erDiagram
  stores ||--o{ suppliers : has
  stores ||--o{ bags : has
  suppliers ||--o{ bags : supplies
  bags ||--o{ products : contains
  products ||--o{ variants : has
  stores ||--o{ sales : records
  sales ||--o{ sale_items : has
  variants ||--o{ sale_items : sold_as
  bags ||--o{ sale_items : commission_from
  sales ||--o{ installments : paid_in
```

Conventions:

- Table and column names in English, `snake_case`, plural tables (`sale_items`).
- Every table has `id uuid default gen_random_uuid()`, `store_id` (except children reachable
  through a parent) and `created_at timestamptz default now()`.
- Money is `numeric(10,2)`. Never float in the database; in TypeScript, money is `number` and
  formatted only at the edge.
- Dates without time (`received_on`, `due_on`) are `date` and interpreted in
  `America/Sao_Paulo`. Use `today_brazil()` in SQL and `todayBrazil()` in TS.
- Constraints live in the database (`check`, `unique`), and are mirrored in zod for good
  messages.

## Security

- RLS on every table. Owner policy: `store_id = public.my_store_id()`.
- Public reads (storefront) use column-level grants for `anon`: only public columns of `stores`,
  only `visible` products.
- Storage: public bucket `fotos` (id kept for existing photo URLs), writes only under `<my_store_id>/`.
- Only the anon/publishable key is used by the app. No service role key anywhere.
- Cron endpoints require `Authorization: Bearer CRON_SECRET`; the database compares a SHA-256
  hash.
- Evolution API key stays server-side.

## Caching

- Storefront data uses `unstable_cache` with tags `store:<slug>` and `products:<storeId>`,
  10-minute revalidation. Dashboard actions call `updateTag` on the affected tag.
  **TO CONFIRM**: migrate to `use cache` / `cacheTag` if Next 16 recommends it (check docs).
- Dashboard uses `staleTimes.dynamic = 30` for instant back navigation; every action calls
  `revalidatePath('/painel', 'layout')`.

## Demo mode

When `NEXT_PUBLIC_SUPABASE_URL` is empty or `NEXT_PUBLIC_DEMO=1`, `createClient()` returns an
in-memory fake that implements the subset of the Supabase client used by the app. Every new
query or RPC must be supported by the demo client, or the feature must be hidden in demo mode.

WhatsApp works the same way: code imports `@/lib/whatsapp`, never `evolution.ts` directly. In
demo mode it uses `lib/whatsapp/demo.ts`, which shows a placeholder QR code, connects by itself a
few seconds later, lists sample groups and keeps sent messages in memory, with no delay between
messages.

## Integrations and failure handling

| Integration | Failure behaviour |
| --- | --- |
| Supabase down or misconfigured | Dashboard redirects to `/status`, which explains which variable is wrong without showing values. |
| Evolution API not configured (outside demo mode) | WhatsApp features show a setup message; "open WhatsApp" links still work. |
| Evolution API disconnected | Broadcast reports partial progress; cron skips that store. |
| Camera unavailable | Manual barcode input. |

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + local | Supabase project URL. Empty = demo mode. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + local | Anon/publishable key. |
| `NEXT_PUBLIC_SITE_URL` | Vercel + local | Base URL for links in messages and emails. |
| `NEXT_PUBLIC_DEMO` | optional | `1` forces demo mode. |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY` | Vercel + local | WhatsApp server. |
| `CRON_SECRET` | Vercel | Authenticates the daily reminder job. |

## Current gaps

- No tests yet (Vitest for `lib/domain` is the next roadmap item).
- The installment schedule exists twice: in `finalize_sale` (SQL) and in `lib/domain/installments.ts` (preview
  and demo mode). Keep both in sync until tests cover them.
- User metadata of accounts created before the English migration uses the key `nome`; `getMyStore` reads both.
