# Glossário

Um conceito, um nome. A coluna **Tela** é o que a usuária vê (português). A coluna **Código** é o
único nome permitido em TypeScript, SQL e rotas que não aparecem para a usuária. A coluna
**Atual** é o nome no código de hoje; ele desaparece na refatoração para inglês (ver ADR 0001).

> Rascunho: os nomes em inglês são propostas. Marque os que quiser trocar.

## Pessoas

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Revendedora | `reseller` | `dono`, "vendedora" | Quem usa a Sacolinha e é dona de uma loja. |
| Empresa | `supplier` | `fornecedora`, "revendedora" | A empresa que passa a sacola consignada para a revendedora. |
| Cliente | `customer` | `cliente` | Quem compra da revendedora. Não tem conta. |

## Loja e vitrine

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Loja | `store` | `loja` | O negócio da revendedora. Uma por conta. |
| Endereço da vitrine | `slug` | `slug` | O caminho da vitrine na URL: `/boutique-rose`. |
| Vitrine | `storefront` | `vitrine` | As páginas públicas de uma loja. |
| Minha loja | `branding` | `loja` (página) | Personalização white label: cor, fonte, formato das fotos, textos, seções. |
| Seções | `sections` | `secoes` | Blocos da vitrine que podem ser ligados, desligados e reordenados. |
| Vantagens | `perks` | `vantagens` | Até 4 diferenciais mostrados na vitrine. |
| Destaque | `hero` | `destaque` | O bloco em destaque no topo da vitrine. |
| Novidades | `newArrivals` | `novidades` | Peças adicionadas recentemente. |

## Ciclo da sacola

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Sacola | `bag` | `sacola` | Um lote consignado de uma empresa, com prazo de devolução. |
| Sacola aberta / fechada | `status: 'open' \| 'closed'` | `aberta` / `fechada` | Só sacolas abertas aceitam vendas. Uma sacola aberta por empresa. |
| Recebida em | `receivedOn` / `received_on` | `recebida_em` | Data em que a sacola foi recebida. |
| Devolver até | `returnBy` / `return_by` | `devolver_ate` | Prazo de devolução. |
| % de lucro | `commissionRate` / `commission_rate` | `percentual_lucro` | Parte de cada venda que fica com a revendedora. |
| Prazo padrão | `defaultTermDays` | `prazo_dias` | Número padrão de dias por sacola daquela empresa. |
| Fechar sacola | `closeBag` | `fecharSacola` | Encerra o ciclo: as peças saem da vitrine. |
| Reabrir sacola | `reopenBag` | n/a | Volta uma sacola fechada para aberta. |
| Transferir peça | `transferProduct` | n/a | Move uma peça de uma sacola fechada para a sacola aberta da mesma empresa. |
| Acerto | `settlement` | `acerto` | O que devolver e quanto pagar à empresa (total vendido menos o lucro). |

## Produtos

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Peça / Produto | `product` | `produto` | Um item à venda. Pertence a uma sacola. |
| Tamanho | `variant` (campo `size`) | `variante`, `tamanho` | Unidade vendável de um produto: tamanho + código de barras + estoque. |
| Código de barras / Etiqueta | `barcode` | `codigo_barras` | Impresso na etiqueta da empresa. Único por loja. |
| Estoque | `stock` | `estoque` | Unidades disponíveis de uma variante. |
| Vendidos | `soldCount` / `sold_count` | `vendidos` | Unidades vendidas de uma variante. |
| Categoria | `category` | `categoria` | Agrupamento de produtos. Vai virar configurável por loja. |
| Visível | `visible` | `visivel` | Aparece na vitrine. |

## Vendas e Caderninho

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Vender / Caixa | `checkout` | `vender`, `caixa` | Tela onde a revendedora bipa as peças e finaliza a venda. |
| Venda | `sale` | `venda` | Uma venda finalizada. Pode misturar peças de sacolas diferentes. |
| Item da venda | `saleItem` / `sale_items` | `venda_itens` | Uma linha da venda, com cópia do nome, tamanho, preço e lucro. |
| Forma de pagamento | `paymentMethod` | `forma_pagamento` | `pix`, `card`, `cash`, `tab`. |
| Caderninho | `tab` | `fiado`, `caderninho` | Venda paga depois, em parcelas. |
| Máximo de parcelas | `maxInstallments` / `max_installments` | n/a | Limite de parcelas do Caderninho por loja (1 a 12). |
| Parcela | `installment` | `parcela` | Um pagamento de uma venda no Caderninho, com data de vencimento. |
| Recebi | `markPaid` | `receberParcela` | A revendedora confirma que uma parcela foi paga. |
| Cobrança / Lembrete | `paymentReminder` | `cobranca` | Mensagem de WhatsApp lembrando a cliente de uma parcela. |
| A receber | `receivables` | "a receber" | Soma das parcelas não pagas. |

## WhatsApp

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Divulgar | `broadcast` | `divulgar` | Enviar novidades para um grupo de WhatsApp. |
| Conectar WhatsApp | `whatsappInstance` | `wa_instancia` | A conexão da loja na Evolution API. |
| Grupo | `whatsappGroup` | `wa_grupo_id` | Grupo de destino da divulgação. |

## Sistema

| Tela | Código | Atual | Significado |
| --- | --- | --- | --- |
| Modo demonstração | `demo mode` | `MODO_DEMO` | O app roda com dados de exemplo na memória, sem Supabase. |
| Painel | `dashboard` (a rota `/painel` continua) | `painel` | Área privada da revendedora. |

## Dúvidas em aberto

- Rotas que a usuária vê (`/painel`, `/cadastro`, `/login`) são texto da interface: continuam em
  português? Sugestão: sim.
- `tab` ou `credit` para "Caderninho": `tab` fica mais perto do sentido original.
