# Fluxos

Cada fluxo lista os passos, as regras de negócio e os casos de exceção. Quando uma regra mudar,
atualize-a aqui no mesmo PR.

> Rascunho feito a partir do código atual e atualizado com as decisões da dona do produto.
> Algumas regras (bloquear peças de sacola fechada, transferir, reabrir, limite de parcelas por
> loja) ainda não estão implementadas; ver roadmap.

## 1. Cadastro e criação da loja

```mermaid
flowchart LR
  A[Página inicial] --> B[Passo 1: nome, e-mail, senha, WhatsApp]
  B --> C[Passo 2: nome da loja, endereço, cidade, tema]
  C --> D[Passo 3: primeira empresa e sacola]
  D --> E{Confirmação de e-mail ligada?}
  E -- sim --> F[Confira seu e-mail] --> G[/auth/confirm] --> H[Painel]
  E -- não --> H
```

Regras:

- O endereço da vitrine (slug) é verificado na hora (`slug_available`) e precisa seguir
  `^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$`. Palavras reservadas (`painel`, `login`, `api`, ...) são
  recusadas.
- O WhatsApp é salvo só com dígitos e com o código do país; `55` é acrescentado quando falta.
- Um gatilho no banco, em `auth.users`, cria a loja, a primeira empresa e a primeira sacola a
  partir dos dados do cadastro. Se os dados não tiverem slug, nenhuma loja é criada.
- Prazo padrão da sacola: 60 dias. Lucro padrão: 30%.

Casos de exceção:

- Endereço ocupado entre a verificação e o envio: a restrição de unicidade do banco falha e a
  usuária vê "Esse endereço de vitrine já está em uso".
- Usuária confirmou o e-mail mas não tem loja: é levada para `/cadastro?erro=sem-loja`.

## 2. Abrir sacola e cadastrar peças

```mermaid
flowchart LR
  A[Tela Sacola] --> B[Nova sacola: escolher ou criar empresa]
  B --> C[Nome, recebida em, dias, % de lucro]
  C --> D[Sacola aberta]
  D --> E[Nova peça: fotos, nome, categoria, preço]
  E --> F[Variantes: tamanho + código de barras + estoque]
  F --> G[Aparece na vitrine]
```

Regras:

- Uma sacola aberta por empresa de cada vez (índice único parcial).
- `returnBy = receivedOn + dias`. Dias entre 7 e 180.
- Uma peça pertence a exatamente uma sacola; sacola, empresa e peça precisam ser da mesma loja
  (garantido por gatilhos).
- O código de barras é único por loja.
- O tamanho é opcional: produtos sem tamanho têm uma única variante com `size = 'Único'`, que
  nunca aparece na tela.
- Cadastro rápido em `/painel/produtos/bipar`: a revendedora bipa todas as etiquetas, completa
  nome e preço numa lista e salva tudo de uma vez. Etiqueta repetida soma na quantidade; código
  já cadastrado ganha estoque; mesmo nome + preço + categoria com tamanhos diferentes viram um
  produto só.
- As categorias oferecidas vêm das categorias da loja (sugeridas pelo segmento).
- As fotos são reduzidas antes do envio e guardadas em `<store_id>/products/<arquivo>`.
- Excluir uma peça que já teve venda só a esconde e zera o estoque, para manter o histórico.

## 3. Caixa (vender)

```mermaid
flowchart LR
  A[Caixa] --> B[Bipar etiqueta ou digitar código]
  B --> C{Encontrou?}
  C -- não --> B
  C -- sim --> D[Adiciona ao carrinho]
  D --> B
  D --> E[Escolher pagamento]
  E --> F{Caderninho?}
  F -- não --> G[Finalizar]
  F -- sim --> H[Nome + WhatsApp da cliente, parcelas, vencimentos] --> G
  G --> I[RPC finalize_sale: trava variantes, confere estoque, baixa, grava venda + itens + parcelas]
```

Regras:

- A conferência e a baixa do estoque acontecem dentro de uma única função do Postgres, com trava
  nas linhas: a mesma unidade nunca é vendida duas vezes.
- O lucro é calculado **por item**, com o % da sacola daquele item; assim uma venda pode
  misturar empresas.
- Os itens da venda guardam uma cópia do nome, tamanho, preço e lucro; editar a peça depois não
  altera vendas passadas.
- Formas de pagamento: Pix, cartão, dinheiro, Caderninho.
- Depois de uma venda, o cache da vitrine daquela loja é apagado.

Casos de exceção:

- Código não encontrado: mostra uma mensagem e mantém a câmera aberta.
- Sem estoque na hora de finalizar: "Sem estoque: <nome> (<tamanho>)", e nada é salvo.
- Peça de sacola fechada: o caixa recusa com "Essa peça é de uma sacola já fechada" e oferece
  transferi-la para a sacola aberta (ver fluxo 5a). Garantido também em `finalize_sale`, não só
  na tela.

## 4. Caderninho e lembretes

Regras:

- O Caderninho exige o nome de quem vai pagar; o WhatsApp é opcional, mas necessário para os
  lembretes.
- Cada loja define o máximo de parcelas (1 a 12, padrão 6) nas configurações do Caderninho. O
  caixa oferece de 1 até esse máximo; `finalize_sale` recusa qualquer valor acima.
- Formas de vencimento:
  - **Data escolhida**: a 1ª parcela nessa data e as outras a cada mês.
  - **Até o fechamento da sacola**: parcelas distribuídas igualmente até o `returnBy` mais
    próximo entre as sacolas das peças vendidas.
- Uma venda fica `paid` quando não tem nenhuma parcela em aberto (mantido por um gatilho).
- A revendedora pode marcar como recebida, desfazer, mudar o vencimento, abrir o WhatsApp com a
  mensagem pronta ou enviar na hora pela Evolution API.
- Configurações da loja: lembrar X dias antes (0 a 15), no dia do vencimento, repetir a cada N
  dias quando atrasada (1 a 30), parar depois de M lembretes de atraso (0 a 10), chave Pix e
  texto da mensagem com `{nome}`, `{valor}`, `{situacao}`, ...
- Tarefa diária (Vercel Cron, 12:00 UTC ≈ 09:00 de Brasília) chama `/api/cron/cobrancas` com o
  `CRON_SECRET`. O banco guarda só o hash do segredo. No máximo 40 lembretes por execução. Lojas
  com o WhatsApp desconectado são puladas.

## 5. Fechar a sacola e fazer o acerto

```mermaid
flowchart LR
  A[Tela Sacola] --> B[Fechar sacola]
  B --> C[Status fechada, closedAt agora]
  C --> D[Peças da sacola saem da vitrine]
  D --> E[Tela de acerto]
  E --> F[Peças a devolver + valor a pagar à empresa]
  F --> G[Imprimir]
```

Regras:

- Valor a pagar à empresa = soma dos itens vendidos − soma do lucro deles.
- Peças a devolver = variantes da sacola com estoque > 0.
- Parcelas do Caderninho em aberto não mudam o acerto: vendas no Caderninho contam como vendidas
  e a revendedora deve à empresa do mesmo jeito. O acerto mostra um aviso com quanto ainda está a
  receber dessas vendas.
- Uma sacola fechada pode ser reaberta a qualquer momento, desde que a empresa não tenha outra
  sacola aberta. Reabrir volta o status para aberta, limpa `closedAt` e deixa visíveis de novo as
  peças com estoque.

## 5a. Transferir uma peça de sacola fechada

Caso de uso: uma peça de uma sacola fechada ficou com a revendedora (por exemplo, ela ficou com a
peça ou comprou) e ela quer vendê-la como parte da sacola atual.

Regras:

- Só peças de sacola fechada podem ser transferidas.
- O destino precisa ser a sacola aberta da mesma empresa. Se essa empresa não tiver sacola
  aberta, a revendedora precisa abrir uma antes.
- A peça mantém fotos, variantes, códigos de barras e estoque; só a sacola muda.
- Depois da transferência, as próximas vendas usam o % de lucro da nova sacola, e a peça conta no
  acerto da nova sacola.
- Vendas passadas da peça continuam ligadas à sacola original (os itens da venda guardam a
  sacola).
- O estoque transferido deixa de aparecer em "peças a devolver" da sacola fechada.
- A peça volta a aparecer na vitrine.
- Feito de forma atômica numa função do Postgres.

## 6. Divulgar novidades no WhatsApp

Regras:

- Conectar: cria a instância na Evolution API, mostra o QR code, e a revendedora lê pelo
  celular em "Aparelhos conectados".
- Escolhe um grupo. Escolhe até 15 peças por envio.
- Texto de abertura opcional, depois uma mensagem por peça (foto, tamanhos em estoque, preço,
  link).
- Intervalo aleatório de 3 a 7 s entre as mensagens, para reduzir o risco de bloqueio.
- Cada peça enviada recebe `newArrivalSentAt`.
- Se o WhatsApp parar de responder no meio do envio, informa quantas foram enviadas.

## 7. Personalização (Minha loja)

Regras:

- Cor livre com ajuste automático de contraste, ou um tema pronto.
- Fontes: esportiva, moderna, elegante, romântica. Formatos de foto: reto, suave, arco.
- Textos com limite de tamanho; `*palavra*` vira itálico na cor da loja.
- Seções podem ser ligadas, desligadas e reordenadas. Até 4 vantagens. Instagram e TikTok.
- Prévia ao vivo ao lado do formulário. Salvar apaga o cache da vitrine.

## 8. Vitrine pública

Regras:

- Mostra só peças visíveis com pelo menos uma variante em estoque.
- 20 peças por página. Cache de 10 minutos, apagado pelas ações do painel.
- "Quero essa!" abre o WhatsApp da loja com a peça e o tamanho escolhido.
- Visitantes anônimos leem só as colunas públicas da loja (nunca a instância do WhatsApp, as
  configurações de cobrança ou a chave Pix).
