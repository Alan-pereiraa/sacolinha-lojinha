# Product

> Draft. Sections marked **TO CONFIRM** need the owner's review.

## Problem

Resellers who work with consignment bags receive a bag of items from a supplier company, sell
what they can within a deadline, return the rest and pay the company the sold value minus their
commission. Today this is tracked on paper or in spreadsheets: it is easy to lose track of what
was sold, who still owes money and how much to pay the company.

## Who uses it

| Persona | Description | Main device |
| --- | --- | --- |
| Reseller | Owns the store. Usually a woman selling from home, to friends, neighbours and WhatsApp groups. Not technical. | Phone |
| Customer | Buys from the reseller. Browses the storefront and orders via WhatsApp. Never logs in. | Phone |
| Supplier company | Hands the bag to the reseller and receives the settlement. Does not use the system (yet). | n/a |

## What it does

1. **White-label storefront**: public page at `/<slug>` with the reseller's name, logo, colour,
   font, photo shape, texts and sections. Each item has a page with a "Quero essa!" button that
   opens WhatsApp.
2. **Bags**: one open bag per supplier company at a time, each with received date, return
   deadline and commission rate.
3. **Products**: photos, sizes (variants), barcode per variant, stock.
4. **Checkout**: scan the label with the phone camera, choose payment (Pix, card, cash, tab),
   finish. Stock is decremented atomically.
5. **Tab ("Caderninho")**: sale on credit, split into installments (store-configurable maximum, up to 12), with automatic
   WhatsApp reminders.
6. **Close bag and settlement**: remaining items leave the storefront, settlement shows what to
   return and how much to pay the company. Printable. Bags can be reopened, and items left from a
   closed bag can be transferred to a current bag.
7. **Broadcast**: send new arrivals to a WhatsApp group (up to 15 items per send).
8. **Demo mode**: the whole app runs with sample data without Supabase.

## Scope

Any consignment-bag resale, not only lingerie: clothing, lingerie, cosmetics, semi-jewellery and
similar. Lingerie is where it started. Consequence: categories must become configurable per store
(see roadmap).

## What it does NOT do

- No online payment or checkout for the customer: orders go through WhatsApp.
- No customer accounts or customer database: tab data belongs to the sale only.
- No access for supplier companies yet. Long-term goal: suppliers become paying customers who
  register items, assemble bags and follow all their resellers (see roadmap). Design the data
  model so a bag can later be created by a supplier.
- No fiscal documents (NF-e).
- No multi-user stores: one login per store.
- No official WhatsApp API for now (see ADR 0002).

## Voice and tone

- Portuguese, informal and warm, as one reseller talking to another: "Pronto!", "Quase lá!".
- No technical jargon on screen: "endereço da vitrine", not "slug"; "Caderninho", not "fiado"
  or "crediário".
- Errors say what to do next: "Esse código de barras já está cadastrado em outra peça."
- Generic for any resale: say "peça" or "produto", never assume lingerie in UI copy.

## Business model

Free for now, while the product is validated. Do not build billing or plan limits yet.

## Success metrics

- **Full cycle**: % of stores that closed at least one bag (used Sacolinha from start to end).
- **Sales per store**: number and value of sales per active store per month.
