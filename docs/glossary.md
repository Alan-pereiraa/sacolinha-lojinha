# Glossary

One concept, one name. The **UI** column is what the user sees (Portuguese). The **Code** column
is the only name allowed in TypeScript, SQL, routes that are not user-facing, and docs.
The **Current** column is the name in the code today; it disappears in the English refactor
(see ADR 0001).

> The English names below are the ones used in code and in the database since migration
> `20261129000000_english_names.sql`.

## People

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Revendedora | `reseller` | `dono`, "vendedora" | The person who uses Sacolinha and owns a store. |
| Empresa | `supplier` | `fornecedora`, "revendedora" | The company that hands the consignment bag to the reseller. |
| Cliente | `customer` | `cliente` | The person who buys from the reseller. Has no account. |

## Store and storefront

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Loja | `store` | `loja` | The reseller's business. One per user account. |
| Endereço da vitrine | `slug` | `slug` | The URL path of the storefront: `/boutique-rose`. |
| Vitrine | `storefront` | `vitrine` | The public pages of a store. |
| Minha loja | `branding` | `loja` (page) | White-label settings: colour, font, photo shape, texts, sections. |
| Seções | `sections` | `secoes` | Storefront blocks that can be toggled and reordered. |
| Vantagens | `perks` | `vantagens` | Up to 4 selling points shown on the storefront. |
| Destaque | `hero` | `destaque` | The highlighted block at the top of the storefront. |
| Novidades | `new arrivals` / `newArrivals` | `novidades` | Recently added products. |

## Bag cycle

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Sacola | `bag` | `sacola` | A consignment batch from one supplier, with a return deadline. |
| Sacola aberta / fechada | `status: 'open' \| 'closed'` | `aberta` / `fechada` | Only open bags accept sales. One open bag per supplier. |
| Recebida em | `receivedOn` / `received_on` | `recebida_em` | Date the bag was received. |
| Devolver até | `returnBy` / `return_by` | `devolver_ate` | Return deadline. |
| % de lucro | `commissionRate` / `commission_rate` | `percentual_lucro` | Share of each sale the reseller keeps. |
| Prazo padrão | `defaultTermDays` | `prazo_dias` | Supplier's default number of days per bag. |
| Fechar sacola | `closeBag` | `fecharSacola` | Ends the cycle: items leave the storefront. |
| Reabrir sacola | `reopenBag` | n/a | Returns a closed bag to open. |
| Transferir peça | `transferProduct` | n/a | Moves a product from a closed bag to an open bag. |
| Acerto | `settlement` | `acerto` | What to return and how much to pay the supplier (sold total minus commission). |

## Products

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Peça / Produto | `product` | `produto` | An item for sale. Belongs to one bag. |
| Tamanho | `variant` (`size` field) | `variante`, `tamanho` | A sellable unit of a product: size + barcode + stock. |
| Código de barras / Etiqueta | `barcode` | `codigo_barras` | Printed on the supplier's label. Unique per store. |
| Estoque | `stock` | `estoque` | Units available for a variant. |
| Vendidos | `soldCount` / `sold_count` | `vendidos` | Units sold for a variant. |
| Categoria | `category` | `categoria` | Product grouping. Will become configurable per store. |
| Visível | `visible` | `visivel` | Shown on the storefront. |

## Sales and tab

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Vender / Caixa | `checkout` | `vender`, `caixa` | Screen where the reseller scans items and finishes a sale. |
| Venda | `sale` | `venda` | A finished checkout. May mix items from different bags. |
| Item da venda | `saleItem` / `sale_items` | `venda_itens` | A line of a sale, with a snapshot of name, size, price and commission. |
| Forma de pagamento | `paymentMethod` | `forma_pagamento` | `pix`, `card`, `cash`, `tab`. |
| Caderninho | `tab` | `fiado`, `caderninho` | Sale paid later in installments. |
| Máximo de parcelas | `maxInstallments` / `max_installments` | n/a | Per-store limit for tab installments (1 to 12). |
| Parcela | `installment` | `parcela` | One payment of a tab sale, with a due date. |
| Recebi | `markPaid` | `receberParcela` | Reseller confirms an installment was paid. |
| Cobrança / Lembrete | `paymentReminder` | `cobranca` | WhatsApp message reminding a customer of an installment. |
| A receber | `receivables` | "a receber" | Sum of unpaid installments. |

## WhatsApp

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Divulgar | `broadcast` | `divulgar` | Sending new arrivals to a WhatsApp group. |
| Conectar WhatsApp | `whatsappInstance` | `wa_instancia` | The store's connection in Evolution API. |
| Grupo | `whatsappGroup` | `wa_grupo_id` | Target group for broadcasts. |

## System

| UI | Code | Current | Meaning |
| --- | --- | --- | --- |
| Modo demonstração | `demo mode` | `MODO_DEMO` | App runs on in-memory sample data, no Supabase. |
| Painel | `dashboard` (route `/painel` stays) | `painel` | Reseller's private area. |

## Open questions

- Routes visible to users (`/painel`, `/cadastro`, `/login`) are user-facing text: keep them in
  Portuguese? Suggested: yes, they are part of the UI.
- `tab` vs `credit` for "Caderninho": `tab` reads closer to the original meaning.

## Stored values

| Column | Values |
| --- | --- |
| `bags.status` | `open`, `closed` |
| `sales.payment_method` | `pix`, `card`, `cash`, `tab` |
| `stores.theme` | `purple`, `blue`, `neutral`, `navy`, `red`, `green`, `pink`, `lilac`, `peach`, `sage` |
| `stores.font` | `sporty`, `modern`, `elegant`, `romantic` |
| `stores.photo_shape` | `square`, `soft`, `arch` |
| `stores.segment` | `lingerie`, `clothing`, `shoes`, `jewelry`, `accessories`, `cosmetics`, `assorted` |
| `stores.sections[].id` | `hero`, `perks`, `new_arrivals`, `about`, `contact` |
| `due_reminders().kind` | `before`, `due_today`, `overdue` |
| `variants.size` for products without size | `Único` (never shown in the UI) |
