# Flows

Each flow lists the steps, the business rules and the edge cases. When a rule changes, update it
here in the same PR.

> Draft reverse-engineered from the current code, updated with the owner's decisions. Some rules
> (blocking closed-bag items, transfer, reopen, per-store installment limit) are not implemented
> yet; see roadmap.

## 1. Sign up and create the store

```mermaid
flowchart LR
  A[Landing page] --> B[Step 1: name, email, password, WhatsApp]
  B --> C[Step 2: store name, slug, city, theme]
  C --> D[Step 3: first supplier and bag]
  D --> E{Email confirmation on?}
  E -- yes --> F[Check your email] --> G[/auth/confirm] --> H[Dashboard]
  E -- no --> H
```

Rules:

- The slug is checked live (`slug_available`) and must match `^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$`.
  Reserved words (`painel`, `login`, `api`, ...) are rejected.
- WhatsApp is stored as digits with country code; `55` is prepended when missing.
- A database trigger on `auth.users` creates the store, the first supplier and the first bag from
  the sign-up metadata. If the metadata has no slug, no store is created.
- Default bag term: 60 days. Default commission: 30%.

Edge cases:

- Slug taken between the live check and submit: the database unique constraint fails and the
  user sees "Esse endereço de vitrine já está em uso".
- User confirmed email but has no store: redirected to `/cadastro?erro=sem-loja`.

## 2. Open a bag and register products

```mermaid
flowchart LR
  A[Bag screen] --> B[New bag: pick or create supplier]
  B --> C[Name, received on, days, commission]
  C --> D[Bag open]
  D --> E[New product: photos, name, category, price]
  E --> F[Variants: size + barcode + stock]
  F --> G[Visible on storefront]
```

Rules:

- One open bag per supplier at a time (unique partial index).
- `returnBy = receivedOn + days`. Days between 7 and 180.
- A product belongs to exactly one bag; bag, supplier and product must belong to the same store
  (enforced by triggers).
- Barcode is unique per store.
- Photos are resized before upload and stored at `<store_id>/products/<file>`.
- Deleting a product that has sales only hides it and zeroes stock, to keep history.

## 3. Checkout (sell)

```mermaid
flowchart LR
  A[Checkout] --> B[Scan label or type code]
  B --> C{Found?}
  C -- no --> B
  C -- yes --> D[Add to cart]
  D --> B
  D --> E[Choose payment]
  E --> F{Tab?}
  F -- no --> G[Finish]
  F -- yes --> H[Customer name + WhatsApp, installments, due dates] --> G
  G --> I[finalize_sale RPC: lock variants, check stock, decrement, insert sale + items + installments]
```

Rules:

- Stock check and decrement happen inside one Postgres function with row locks: the same unit
  can never be sold twice.
- Commission is computed **per item** using that item's bag rate, so one sale can mix suppliers.
- Sale items store a snapshot of name, size, price and commission; later edits to the product do
  not change past sales.
- Payment methods: Pix, card, cash, tab.
- After a sale the storefront cache for that store is invalidated.

Edge cases:

- Barcode not found: message, keep the camera open.
- Out of stock at finish time: "Sem estoque: <name> (<size>)", nothing is saved.
- Item whose bag is closed: checkout refuses it with "Essa peça é de uma sacola já fechada" and
  offers to transfer it to an open bag (see flow 5a). Enforced in `finalize_sale` too, not only
  in the UI.

## 4. Tab ("Caderninho") and reminders

Rules:

- Tab requires the payer's name; WhatsApp is optional but needed for reminders.
- Each store sets its maximum number of installments (1 to 12, default 6) in the tab settings.
  Checkout offers 1 up to that maximum; `finalize_sale` rejects anything above it.
- Due date modes:
  - **Chosen date**: first installment on that date, then one per month.
  - **By bag deadline**: installments spread evenly until the earliest `returnBy` among the bags
    of the items sold.
- A sale is `paid` when it has no unpaid installment (kept in sync by a trigger).
- The reseller can mark paid, undo, change the due date, open WhatsApp with a ready message, or
  send now via Evolution API.
- Store settings: remind X days before (0 to 15), on the due day, repeat every N days when late
  (1 to 30), stop after M late reminders (0 to 10), Pix key, message template with placeholders
  `{nome}`, `{valor}`, `{situacao}`, ...
- Daily job (Vercel Cron, 12:00 UTC ≈ 09:00 Brasília) calls `/api/cron/cobrancas` with
  `CRON_SECRET`. The database only stores the secret's hash. Max 40 reminders per run. Stores
  whose WhatsApp is disconnected are skipped.

## 5. Close the bag and settle

```mermaid
flowchart LR
  A[Bag screen] --> B[Close bag]
  B --> C[Status closed, closedAt now]
  C --> D[Bag products hidden from storefront]
  D --> E[Settlement screen]
  E --> F[Items to return + amount to pay supplier]
  F --> G[Print]
```

Rules:

- Amount to pay supplier = sum of sold items − sum of their commissions.
- Items to return = variants of the bag with stock > 0.
- Unpaid tab installments do not change the settlement: tab sales count as sold and the reseller
  owes the supplier regardless. The settlement shows an informative note with how much is still
  receivable from those sales.
- A closed bag can be reopened at any time, as long as its supplier has no other open bag.
  Reopening sets status back to open, clears `closedAt` and makes its in-stock products visible
  again.

## 5a. Transfer a product from a closed bag

Use case: an item from a closed bag stayed with the reseller (e.g. she kept it or bought it) and
she wants to sell it as part of a current bag.

Rules:

- Only products from a closed bag can be transferred, and only into an open bag of the same store.
- The product keeps its photos, variants, barcodes and stock; only its bag changes.
- After the transfer, future sales use the new bag's commission rate, and the product counts in
  the new bag's settlement.
- Past sales of that product stay attached to the original bag (sale items store their bag).
- The transferred stock no longer appears in the closed bag's "items to return".
- The product becomes visible on the storefront again.
- Done atomically in a Postgres function.
- The target must be the open bag of the same supplier. If that supplier has no open bag, the
  reseller must open one first.

## 6. Broadcast new arrivals on WhatsApp

Rules:

- Connect: create Evolution API instance, show QR code, reseller scans it in "Aparelhos
  conectados".
- Choose one group. Choose up to 15 products per send.
- Optional opening text, then one message per product (photo, sizes in stock, price, link).
- Random 3–7 s delay between messages to reduce ban risk.
- Each sent product gets `newArrivalSentAt` set.
- If WhatsApp stops responding mid-send, report how many were sent.

## 7. Branding (Minha loja)

Rules:

- Free colour with automatic contrast adjustment, or a preset theme.
- Fonts: elegant, romantic, modern. Photo shapes: arch, soft, square.
- Texts with length limits; `*word*` renders as italic in the store colour.
- Sections can be toggled and reordered. Up to 4 perks. Instagram and TikTok handles.
- Live preview next to the form. Saving invalidates the storefront cache.

## 8. Public storefront

Rules:

- Shows only visible products with at least one variant in stock.
- 20 products per page. Cached for 10 minutes, invalidated by dashboard actions.
- "Quero essa!" opens WhatsApp to the store's number with the product and chosen size.
- Anonymous visitors can read only the public columns of the store (never WhatsApp instance,
  reminder settings or Pix key).
