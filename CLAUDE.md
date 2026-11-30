@AGENTS.md

# Sacolinha

Storefront and sales system for resellers who work with consignment bags. Each reseller gets a
white-label store, registers the items in the bag, sells by scanning barcodes, and at the end of
the cycle gets a ready-made settlement with the supplier company.

Read before working:

- `docs/product.md`: who it is for, what it does and does not do
- `docs/glossary.md`: business terms and their names in code (mandatory for naming)
- `docs/flows.md`: user flows and their business rules
- `docs/architecture.md`: layers, data flow, database, integrations
- `docs/conventions.md`: how code is written in this repository
- `docs/decisions/`: decisions already made; do not undo them without a new ADR
- `docs/roadmap.md`: what is next

## Commands

```bash
npm install
npm run dev          # http://localhost:3000, demo mode when NEXT_PUBLIC_SUPABASE_URL is empty
npm run lint
npm run build
npm test             # Vitest, unit tests of src/lib/domain
npx supabase db push # apply migrations to the linked project
npm run db:types     # regenerate src/lib/supabase/database.types.ts after a migration
```

## Non-negotiable rules

1. Code identifiers, file names, tables and columns are in English. User-facing text is in
   Brazilian Portuguese. Use the names from `docs/glossary.md`.
2. No comments in code. Make intent obvious through naming and small functions. The "why"
   goes in the commit message, the PR description or an ADR.
3. Commit messages, PR descriptions and docs are in English.
4. Every table has RLS enabled with policies scoped to `my_store_id()`. Never use the service
   role key in the app.
5. Anything that must be atomic (stock, sales, installments) is a Postgres function called via
   `rpc`, never a sequence of client queries.
6. Every Server Action validates input with zod and returns friendly Portuguese errors. Never
   show raw database errors to the user.
7. Mobile first: every screen must work on a phone with one hand. Test at 375px wide.
8. Demo mode must keep working. Any new data access needs a demo implementation.
9. Business rules that can be pure functions live in `src/lib` and have Vitest tests.
10. Work on a branch from `develop` and open a PR to `develop`. Never push directly to `develop` or `main`.

## Definition of done

- `npm run lint`, `npm run build` and `npm test` pass
- Works in demo mode
- Checked on a phone-sized viewport
- New migration included when the schema changes, with RLS
- Docs updated when a flow, rule or decision changes

## Branches e commits

Duas branches fixas:

- `main`: produção. Só recebe `develop` por merge, quando uma versão vai para o ar.
- `develop`: integração. Toda branch de trabalho sai dela e volta para ela por Pull Request.

As duas sempre funcionam. Todo trabalho acontece em branches curtas que saem da `develop`.

### Quando criar uma branch

Pergunta-teste: "se eu abandonar isso, a `develop` continua funcionando?". Se a resposta depende de a mudança dar certo, crie uma branch.

- Crie branch para: funcionalidade nova (mesmo pequena), correção de bug que precisa ser testada, trabalho que leva mais de uma sessão, mudança arriscada (migração do Supabase, refatoração), algo urgente enquanto outra tarefa está pela metade.
- Nunca commite direto na `main` nem na `develop`; até um typo passa por branch e PR.
- Uma branch por assunto. O critério é "essa mudança faz sentido sozinha?", não "qual arquivo estou mexendo".
  - Bug relacionado à tarefa atual: mesma branch, commit separado.
  - Bug sem relação: nova branch a partir da `develop` atualizada.
  - Branch anterior já mergeada: sempre nova branch a partir da `develop` atualizada.
- Branches vivem dias, não semanas. Apague depois do merge (`git branch -d nome`).

Fluxo básico:

```bash
git checkout develop
git pull
git checkout -b fix/login-senha-vazia
# edita, testa
git add -p
git commit -m "fix(login): block submit with empty password"
git push -u origin fix/login-senha-vazia
# abre o PR, revisa, faz o merge, apaga a branch
```

### Nome das branches

Formato `tipo/descricao-curta`, com o mesmo tipo usado no commit:

| Tipo | Quando usar | Exemplo |
|---|---|---|
| `feature/` | Funcionalidade nova | `feature/relatorio-vendas-por-periodo` |
| `fix/` | Correção de bug | `fix/login-senha-invalida` |
| `hotfix/` | Correção urgente em produção | `hotfix/checkout-travando` |
| `refactor/` | Reorganizar código sem mudar comportamento | `refactor/servico-autenticacao` |
| `docs/` | Documentação | `docs/guia-instalacao` |
| `chore/` | Manutenção, dependências, configs | `chore/atualiza-next` |
| `test/` | Testes | `test/calculo-comissao` |

- Tudo minúsculo, palavras separadas por hífen, sem acento, cedilha ou espaço.
- Específico: `fix/login-senha-invalida`, não `fix/login`.
- Com issue, número na frente: `fix/42-login-senha-invalida`.

### Mensagens de commit

Padrão do projeto: Conventional Commits, em inglês, no imperativo (`add`, `fix`, `remove`; nunca `fixed`, `corrigi`). Teste: "If applied, this commit will ..." + a mensagem precisa fazer sentido.

```
tipo(escopo): descrição curta

Corpo opcional explicando o PORQUÊ da mudança.
O código já mostra o como.

Closes #42
```

- `tipo`: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`.
- `escopo`: opcional, a parte do sistema afetada (`login`, `catalog`, `checkout`, `reseller`).
- Primeira linha com até ~72 caracteres, minúscula depois dos dois-pontos, sem ponto final.
- `Closes #42` no final fecha a issue quando o PR é mergeado.

Exemplos:

```
feat(report): add date range filter
fix(login): block submit with empty password
refactor(checkout): extract commission calculation to service
chore: upgrade Next.js
docs: add setup steps to README
```

### Boas práticas

- Um commit = uma mudança lógica, pequena o bastante para ser revertida sem levar outra coisa junto.
- Commits pequenos e frequentes; nada de um commit gigante com "várias correções".
- Não misture assuntos: correção de bug e formatação em commits separados.
- Revise antes de commitar (`git diff`, `git add -p`).
- Cada commit deve compilar e passar no lint/testes, se possível.
- Nunca commite segredos (`.env`, chaves do Supabase, senhas) nem arquivos gerados (`node_modules/`, `.next/`, builds).
- Evite mensagens vagas: `update`, `ajustes`, `wip`, `teste`.
- Mantenha a branch atualizada com rebase na `develop`: `npm run rebase:develop`. O script reaplica cada commit rodando `npm test` e para no primeiro que quebrar os testes. Depois, `git push --force-with-lease`.
- Merge só da `develop` para a `main`, nunca o contrário; `hotfix/` sai da `main` e volta para a `main` e para a `develop`.

### Pull Requests

- `main` e `develop` devem ser protegidas: tudo entra por PR, com CI (lint, testes, build) passando.
- PRs de trabalho apontam para a `develop`. O PR `develop` → `main` é o lançamento de uma versão.
- Se a revisão pedir mudanças ou o CI falhar, corrija na mesma branch; o PR se atualiza sozinho.
- Cada tarefa vira uma issue numerada, referenciada no nome da branch e no `Closes #N` do commit/PR.
