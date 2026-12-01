# Produto

> Rascunho.

## Problema

Revendedoras que trabalham com sacola consignada recebem de uma empresa uma sacola de peças,
vendem o que conseguem dentro de um prazo, devolvem o resto e pagam à empresa o valor vendido
menos o lucro delas. Hoje isso é controlado no papel ou em planilha: é fácil perder a conta do
que foi vendido, de quem ainda deve e de quanto pagar à empresa.

## Quem usa

| Pessoa | Descrição | Aparelho principal |
| --- | --- | --- |
| Revendedora | Dona da loja. Normalmente vende de casa, para amigas, vizinhas e grupos de WhatsApp. Não é da área de tecnologia. | Celular |
| Cliente | Compra da revendedora. Navega na vitrine e pede pelo WhatsApp. Nunca faz login. | Celular |
| Empresa | Passa a sacola para a revendedora e recebe o acerto. Ainda não usa o sistema. | n/a |

## O que faz

1. **Vitrine white label**: página pública em `/<slug>` com nome, logo, cor, fonte, formato das
   fotos, textos e seções da revendedora. Cada peça tem uma página com o botão "Quero essa!", que
   abre o WhatsApp.
2. **Sacolas**: uma sacola aberta por empresa de cada vez, cada uma com data de recebimento,
   prazo de devolução e % de lucro.
3. **Produtos**: fotos, tamanhos opcionais (variantes), código de barras por variante, estoque.
   Cadastro rápido: bipar a sacola inteira e completar nome e preço numa lista, salvar e cadastrar
   outro, duplicar produto.
4. **Caixa**: bipar a etiqueta com a câmera do celular, escolher o pagamento (Pix, cartão,
   dinheiro, Caderninho) e finalizar. O estoque é baixado de forma atômica.
5. **Caderninho**: venda a prazo, dividida em parcelas (máximo configurável por loja, até 12),
   com lembretes automáticos pelo WhatsApp.
6. **Fechar sacola e acerto**: as peças restantes saem da vitrine, e o acerto mostra o que
   devolver e quanto pagar à empresa. Pode ser impresso. A sacola pode ser reaberta, e peças que
   sobraram de uma sacola fechada podem ser transferidas para a sacola atual.
7. **Divulgar**: enviar novidades para um grupo de WhatsApp (até 15 peças por envio).
8. **Modo demonstração**: o app inteiro roda com dados de exemplo, sem Supabase.

## Escopo

Qualquer revenda por sacola consignada, não só lingerie: roupas, lingerie, cosméticos,
semijoias e similares. A lingerie é onde tudo começou. Por isso cada loja escolhe um segmento, e as
categorias são configuráveis por loja, com sugestões prontas por segmento.

## O que NÃO faz

- Sem pagamento online para a cliente: os pedidos passam pelo WhatsApp.
- Sem conta de cliente nem cadastro de clientes: os dados do Caderninho pertencem só à venda.
- Sem acesso para as empresas, por enquanto. Objetivo de longo prazo: as empresas viram
  clientes pagantes, que cadastram peças, montam sacolas e acompanham todas as suas
  revendedoras (ver roadmap). O modelo de dados deve permitir que, no futuro, uma sacola seja
  criada pela empresa.
- Sem nota fiscal (NF-e).
- Sem várias pessoas por loja: um login por loja.
- Sem a API oficial do WhatsApp, por enquanto (ver ADR 0002).

## Tom de voz

- Português, informal e acolhedor, como uma revendedora falando com outra: "Pronto!",
  "Quase lá!".
- Sem termos técnicos na tela: "endereço da vitrine", e não "slug"; "Caderninho", e não "fiado"
  ou "crediário".
- Os erros dizem o que fazer em seguida: "Esse código de barras já está cadastrado em outra
  peça."
- Genérico para qualquer revenda: diga "peça" ou "produto", nunca suponha lingerie nos textos.

## Modelo de negócio

Grátis por enquanto, enquanto o produto é validado. Não construir cobrança nem limites de plano
ainda.

## Métricas de sucesso

- **Ciclo completo**: % de lojas que fecharam pelo menos uma sacola (usaram a Sacolinha do
  começo ao fim).
- **Vendas por loja**: número e valor das vendas por loja ativa por mês.
