# Arquitetura

> Descreve a arquitetura que o código segue. Onde o código ainda é diferente, a diferença está em
> "Diferenças atuais".

## Visão geral

```mermaid
flowchart LR
  subgraph Navegador
    SF[Páginas da vitrine]
    DB[Páginas do painel]
    CAM[Leitor de código de barras]
  end
  subgraph Vercel
    RSC[Server Components]
    SA[Server Actions]
    RH[Route Handlers: confirmação de e-mail, cron]
    PX[proxy.ts: renova a sessão + protege /painel]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[(Postgres + RLS)]
    ST[Storage: bucket de fotos]
  end
  EVO[Evolution API numa VPS]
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

## Tecnologias

| Parte | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, Turbopack). Leia `node_modules/next/dist/docs/` antes de usar qualquer API |
| Interface | React 19, Tailwind CSS 4, shadcn/ui (em `src/components/ui`), ícones Lucide |
| Validação | zod 4 |
| Banco, login e arquivos | Supabase (Postgres + RLS, Auth, Storage) |
| Código de barras | `barcode-detector` (API nativa, com ZXing em WebAssembly como alternativa) |
| WhatsApp | Evolution API v2, auto-hospedada |
| Hospedagem | Vercel (região `gru1`), Vercel Cron |
| Testes | Vitest |

## Estrutura de pastas

```
src/
  app/                     só rotas: page, layout, loading, route handlers, actions
    (auth)/                entrar, cadastro em passos, esqueci a senha
    [slug]/                vitrine pública
    painel/                painel da revendedora (a URL continua em português)
      <funcionalidade>/
        page.tsx           Server Component: carrega os dados e renderiza
        actions.ts         Server Actions desta funcionalidade
        *.tsx              client components usados só por esta funcionalidade
    api/cron/              tarefas agendadas
  components/              componentes usados por mais de uma funcionalidade
  lib/
    domain/                regras de negócio puras, sem I/O, 100% testadas
    data/                  funções de acesso a dados (consultas ao Supabase), um arquivo por entidade
    supabase/              clientes: servidor, navegador, público (anon), proxy; envio de fotos pelo navegador
    demo/                  cliente falso do Supabase, em memória, usado no modo demonstração
    whatsapp/              cliente da Evolution API
    types.ts               tipos do domínio em camelCase (Store, Bag, Product, Sale, Installment…)
    errors.ts              erro do banco → mensagem em português
    cache-tags.ts          etiquetas do cache da vitrine
    config.ts              variáveis de ambiente e detecção do modo demonstração
  proxy.ts
supabase/
  migrations/              um arquivo SQL por mudança; nunca edite uma migration já aplicada
  templates/               modelos de e-mail do Auth
```

## Camadas e regras

1. **Páginas (Server Components)** carregam os dados por `lib/data` e passam objetos simples
   para os client components. Nunca chamam o `supabase` diretamente.
2. **Client components** cuidam só da interação. Chamam Server Actions; nunca importam
   `lib/data` nem os clientes do servidor.
3. **Server Actions** são o único caminho de gravação a partir da tela. Cada uma:
   1. valida a entrada com um schema zod;
   2. pega a sessão e a loja com `getMyStore()` (manda para o login se não houver sessão);
   3. chama `lib/data` ou uma RPC;
   4. traduz os erros para uma mensagem amigável em português;
   5. apaga os caches (`updateTag` para as etiquetas da vitrine, `revalidatePath` para o painel);
   6. devolve `{ error }` ou `{ ok, ... }`, ou redireciona.
4. **`lib/domain`** guarda funções puras: cálculo das parcelas, lucro, totais do acerto, escolha
   dos lembretes, modelos de mensagem, formatação. Sem Supabase e sem imports do Next.js.
5. **Funções do Postgres** guardam toda operação que precisa ser atômica ou de permissões
   especiais (finalizar venda, gatilho do cadastro, consultas dos lembretes). São
   `security definer`, com `set search_path = ''`, e verificam `my_store_id()` por conta própria.
6. **Route Handlers** só para o que não é ação da tela: links dos e-mails de login e cron.

## Fluxo de dados

```mermaid
sequenceDiagram
  participant UI as Client component
  participant SA as Server Action (app/painel/<funcionalidade>/actions.ts)
  participant RSC as Página (Server Component)
  participant D as lib/data
  participant DOM as lib/domain
  participant SB as Supabase (Postgres + RLS)

  RSC->>D: getMyStore(), listOpenBags(), …
  D->>SB: select … (snake_case)
  SB-->>D: linhas
  D-->>RSC: objetos em camelCase
  RSC->>DOM: totais, situações, rótulos
  RSC-->>UI: props simples
  UI->>SA: formulário / chamada
  SA->>SA: validação com zod
  SA->>D: saveProduct(), finalizeSale(), …
  D->>SB: insert / update / rpc
  SA->>SA: friendlyError(), updateTag(), revalidatePath()
  SA-->>UI: { error } | { ok } | redirect
```

Como o Supabase é consultado:

- `lib/data/*` é o único lugar que chama `supabase.from(...)` ou `supabase.rpc(...)`. Cada função
  cria o cliente de que precisa:
  - `createClient()` de `lib/supabase/server` para a revendedora logada (cookies, RLS como a
    usuária);
  - `createPublicClient()` de `lib/supabase/public` para a vitrine e o cron (chave anon, sem
    cookies, para que os resultados possam ir para o `unstable_cache`);
  - `createClient()` de `lib/supabase/client` só para o envio de fotos pelo navegador.
- Todos os clientes são tipados com `Database` (tipos gerados). As linhas voltam em `snake_case` e
  são convertidas com `toCamel` (`lib/data/rows.ts`) ou um conversor pequeno. Relações aninhadas
  (`bags(suppliers(name))`) são achatadas no mesmo arquivo.
- As gravações devolvem `{ error: string | null }` com a mensagem bruta do banco; as ações a
  traduzem para português com `friendlyError` (`lib/errors.ts`).
- `getMyStore()` usa o `cache` do React, então uma página e seu layout compartilham uma única
  verificação de login e uma única consulta da loja por requisição.
- No modo demonstração, todas as fábricas de cliente devolvem o cliente falso de
  `lib/demo/client.ts`, que entende os mesmos nomes de tabela, filtros, relações e RPCs.

## Modelo de dados

```mermaid
erDiagram
  stores ||--o{ suppliers : tem
  stores ||--o{ bags : tem
  suppliers ||--o{ bags : fornece
  bags ||--o{ products : contem
  products ||--o{ variants : tem
  stores ||--o{ sales : registra
  sales ||--o{ sale_items : tem
  variants ||--o{ sale_items : vendida_como
  bags ||--o{ sale_items : lucro_de
  sales ||--o{ installments : paga_em
```

Convenções:

- Tabelas e colunas em inglês, `snake_case`, tabelas no plural (`sale_items`).
- Toda tabela tem `id uuid default gen_random_uuid()`, `store_id` (exceto tabelas filhas
  alcançadas por uma tabela mãe) e `created_at timestamptz default now()`.
- Dinheiro é `numeric(10,2)`. Nunca float no banco; em TypeScript, dinheiro é `number` e só é
  formatado na hora de mostrar.
- Datas sem hora (`received_on`, `due_on`) são `date` e interpretadas no fuso
  `America/Sao_Paulo`. Use `today_brazil()` no SQL e `todayBrazil()` no TS.
- As restrições ficam no banco (`check`, `unique`) e são repetidas no zod para dar boas
  mensagens.

## Segurança

- RLS em todas as tabelas. Política da dona: `store_id = public.my_store_id()`.
- Leituras públicas (vitrine) usam permissões por coluna para `anon`: só as colunas públicas de
  `stores` e só produtos `visible`.
- Storage: bucket público `fotos` (o id foi mantido para não quebrar as URLs das fotos que já
  existem), gravação só dentro de `<my_store_id>/`.
- O app usa só a chave anon/publishable. Nenhuma chave service role em lugar nenhum.
- As rotas de cron exigem `Authorization: Bearer CRON_SECRET`; o banco compara um hash SHA-256.
- A chave da Evolution API fica só no servidor.

## Cache

- Os dados da vitrine usam `unstable_cache` com as etiquetas `store:<slug>` e
  `products:<storeId>`, validade de 10 minutos. As ações do painel chamam `updateTag` na etiqueta
  afetada. Ver ADR 0007.
- O Supabase não guarda o resultado das consultas; o cache dos dados é responsabilidade do app.
  As fotos passam pela CDN do Supabase Storage e pelo `next/image`.
- Nenhuma biblioteca de dados no navegador (TanStack Query, SWR). Os dados são buscados nos
  Server Components; para resposta instantânea, use o `useOptimistic` do React. Ver ADR 0007.
- O painel usa `staleTimes.dynamic = 30` para voltar a uma tela sem esperar; toda ação chama
  `revalidatePath('/painel', 'layout')`.

## Modo demonstração

Quando `NEXT_PUBLIC_SUPABASE_URL` está vazia ou `NEXT_PUBLIC_DEMO=1`, `createClient()` devolve um
cliente falso, em memória, que implementa a parte do cliente do Supabase usada pelo app. Toda
consulta ou RPC nova precisa ser suportada pelo cliente falso, ou a funcionalidade precisa ficar
escondida no modo demonstração.

## Integrações e tratamento de falhas

| Integração | Comportamento na falha |
| --- | --- |
| Supabase fora do ar ou mal configurado | O painel redireciona para `/status`, que explica qual variável está errada sem mostrar os valores. |
| Evolution API não configurada | As funções de WhatsApp mostram uma mensagem de configuração; os links "abrir WhatsApp" continuam funcionando. |
| Evolution API desconectada | A divulgação informa o progresso parcial; o cron pula aquela loja. |
| Câmera indisponível | Digitação manual do código. |

## Variáveis de ambiente

| Nome | Onde | Para quê |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + local | URL do projeto Supabase. Vazia = modo demonstração. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + local | Chave anon/publishable. |
| `NEXT_PUBLIC_SITE_URL` | Vercel + local | Endereço base dos links nas mensagens e e-mails. |
| `NEXT_PUBLIC_DEMO` | opcional | `1` força o modo demonstração. |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY` | Vercel + local | Servidor do WhatsApp. |
| `CRON_SECRET` | Vercel | Autentica a tarefa diária de lembretes. |

## Diferenças atuais

- A regra das parcelas existe duas vezes: em `finalize_sale` (SQL) e em
  `lib/domain/installments.ts` (prévia e modo demonstração). Os testes cobrem a versão em
  TypeScript; mantenha as duas iguais.
- Os dados de usuária das contas criadas antes da migration para inglês usam a chave `nome`;
  `getMyStore` lê as duas.
- Restam 8 diretivas `eslint-disable-next-line` no código (uso de `<img>` em fotos externas e
  dependências de hooks). Ver a exceção em `docs/convencoes.md`.
