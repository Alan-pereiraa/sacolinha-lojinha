# Convenções

> Rascunho.

## Idiomas

| O quê | Idioma |
| --- | --- |
| Nomes no código (variáveis, funções, tipos, arquivos, pastas, tabelas, colunas, funções SQL) | Inglês |
| Textos para a usuária (rótulos, mensagens, erros, e-mails, mensagens de WhatsApp) | Português do Brasil |
| URLs que a usuária vê (`/painel`, `/cadastro`, `/login`) | Português |
| Documentação (`docs/`, `CLAUDE.md`, ADRs) | Português |
| Nomes de branch, mensagens de commit e descrições de PR | Inglês |
| Comentários no código | nenhum |

Os nomes vêm do `docs/glossario.md`. Se faltar um conceito lá, acrescente no mesmo PR.

## Sem comentários

- Não escreva comentários em TypeScript, SQL ou CSS.
- Se o código precisa de um comentário, renomeie ou extraia uma função até não precisar mais.
- Decisões que não são óbvias ("por que 3 a 7 s entre as mensagens?") vão numa constante com
  nome (`MIN_DELAY_BETWEEN_MESSAGES_MS`), na mensagem de commit ou num ADR.
- Também não use JSDoc.
- Única exceção: diretivas de ferramenta que não explicam nada, como
  `// eslint-disable-next-line <regra>`. Use só quando não houver como resolver no código.

## TypeScript

- `strict` ligado. Sem `any`; use `unknown` e refine o tipo.
- Prefira `type` a `interface`.
- Só exportações nomeadas, exceto onde o Next.js exige `export default` (`page`, `layout`, ...).
- Arquivos e pastas em `kebab-case`: `barcode-reader.tsx`. Componentes em `PascalCase`, funções e
  variáveis em `camelCase`, constantes em `UPPER_SNAKE_CASE`.
- As linhas do banco são convertidas para tipos camelCase em `lib/data`; snake_case nunca chega
  aos componentes.
- Tipos do Supabase gerados em `src/lib/supabase/database.types.ts` com `npm run db:types`
  (precisa de `npx supabase link`). Gere de novo no mesmo PR de cada migration. Todos os clientes
  são tipados com `Database`; `lib/data` não converte linhas à mão. Nunca edite esse arquivo à
  mão.
- Dinheiro é um número em reais; formate só com `formatBRL()`.
- Datas de calendário são strings ISO `YYYY-MM-DD`; nunca use `new Date()` para "hoje", use
  `todayBrazil()`.

## React e Next.js

- Server Components por padrão. Use `"use client"` só para estado, efeitos e APIs do navegador.
- Client components pequenos e nas pontas da árvore.
- Formulários usam Server Actions com `useActionState`; devolvem `{ error?: string; ok?: string }`.
- `loading.tsx` em todo segmento de rota que consulta o banco.
- Antes de usar qualquer API do Next.js, leia o guia correspondente em
  `node_modules/next/dist/docs/`. Esta versão é diferente do que você talvez conheça (ex.:
  `proxy.ts` em vez de `middleware.ts`).

## Estilo visual

- Só Tailwind; sem CSS modules e sem `style` inline, exceto para as cores dinâmicas da loja.
- Tokens de design (cor, fonte e formato de foto da loja) são variáveis CSS definidas na raiz da
  loja e usadas pelos valores de tema do Tailwind em `globals.css`.
- Celular primeiro: classes base para 375px, depois `sm:`/`md:` para telas maiores.
- Áreas de toque com pelo menos 44×44 px. Ações principais ao alcance do polegar (parte de baixo
  da tela).
- Toda combinação de cores precisa passar no contraste WCAG AA, inclusive as cores
  personalizadas da loja.

## Banco e migrations

- Uma migration por mudança: `supabase/migrations/<AAAAMMDDHHMMSS>_<nome_curto>.sql`.
- Nunca edite uma migration já aplicada em produção. Corrija com uma nova.
- Toda tabela nova: RLS ligado + políticas na mesma migration.
- Funções do Postgres: `security definer`, `set search_path = ''`, nomes completos
  (`public.sales`), e validam a loja de quem chama.
- Nenhum passo manual de SQL no README: se a produção precisa, vai numa migration.

## Erros

- Server Actions nunca lançam exceção para o cliente em falhas esperadas; devolvem `{ error }`.
- Traduza os erros do banco pelo nome da restrição, num único lugar (`lib/errors.ts`), para
  mensagens em português.
- Mensagem padrão: "Não deu certo agora. Tente de novo."
- Registre erros inesperados com `console.error` e um prefixo `[funcionalidade]`.

## Testes

- Vitest para tudo em `lib/domain`: cálculo das parcelas, lucro, acerto, escolha dos lembretes,
  modelos de mensagem, validação do endereço da vitrine, formatação.
- Arquivos de teste ao lado do código: `installments.ts` → `installments.test.ts`.
- Quando uma função SQL implementa uma regra que também existe em TS (ex.: vencimentos), as duas
  precisam ter os mesmos casos de teste, listados no arquivo de teste.
- Correção de bug = teste falhando primeiro, quando o bug está em `lib/domain`.
- Sem testes de ponta a ponta por enquanto (ADR 0006).

## Git e PRs

O guia completo está na seção "Branches e commits" do `CLAUDE.md`. Resumo:

- Duas branches fixas: `main` (produção) e `develop` (integração).
- Toda tarefa vira uma issue numerada e ganha uma branch a partir da `develop`, com nome em
  inglês: `tipo/<numero-da-issue>-short-description`. Ex.: `feat/8-block-closed-bag-sale`,
  `fix/21-empty-password-login`.
- Tipos: `feat`, `fix`, `hotfix`, `refactor`, `docs`, `chore`, `test` (os mesmos do commit).
- Commits em inglês, no padrão Conventional Commits: `feat(checkout): block closed bag items`.
- A branch de tarefa abre um PR para a `develop`. O merge é feito com **Rebase and merge** (sem
  commit de merge). Antes, mantenha a branch atualizada com `npm run rebase:develop`, que roda os
  testes em cada commit.
- Para lançar uma versão, abre-se um PR da `develop` para a `main`.
- Todo PR roda `.github/workflows/ci.yml` (lint, testes, build no modo demonstração). `main` e
  `develop` são protegidas: só aceitam PR com o CI passando.
- A prévia da Vercel é testada no celular antes do merge.
- Descrição do PR (em inglês): o que mudou, por quê, como testar, capturas de tela para mudanças
  visuais, se inclui migration (sim/não), e `Closes #N`.
