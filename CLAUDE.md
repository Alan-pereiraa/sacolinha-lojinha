@AGENTS.md

# Sacolinha

Vitrine e sistema de vendas para revendedoras que trabalham com sacola consignada. Cada
revendedora tem uma loja white label, cadastra as peças da sacola, vende bipando o código de
barras e, no fim do ciclo, recebe pronto o acerto com a empresa.

Leia antes de trabalhar:

- `docs/produto.md`: para quem é, o que faz e o que não faz
- `docs/glossario.md`: termos do negócio e seus nomes no código (obrigatório para dar nomes)
- `docs/fluxos.md`: fluxos de uso e suas regras de negócio
- `docs/arquitetura.md`: camadas, fluxo de dados, banco, integrações
- `docs/convencoes.md`: como o código é escrito neste repositório
- `docs/decisoes/`: decisões já tomadas; não desfaça nenhuma sem um novo ADR
- `docs/roadmap.md`: o que vem a seguir

## Comandos

```bash
npm install
npm run dev             # http://localhost:3000, modo demonstração quando NEXT_PUBLIC_SUPABASE_URL está vazia
npm run lint
npm run build
npm test                # Vitest, testes unitários de src/lib/domain
npx supabase db push    # aplica as migrations no projeto vinculado
npm run db:types        # gera de novo src/lib/supabase/database.types.ts depois de uma migration
npm run rebase:develop  # rebaseia a branch atual na develop rodando os testes em cada commit
```

## Regras inegociáveis

1. Nomes no código, nomes de arquivos, tabelas e colunas em inglês. Textos para a usuária em
   português do Brasil. Use os nomes do `docs/glossario.md`.
2. Nenhum comentário no código. A intenção fica clara pelos nomes e por funções pequenas. O
   "porquê" vai na mensagem de commit, na descrição do PR ou em um ADR. Única exceção: diretivas
   de ferramenta como `// eslint-disable-next-line <regra>`.
3. Documentação em português. Nomes de branch, mensagens de commit e descrições de PR em inglês.
4. Toda tabela tem RLS ligado, com políticas restritas a `my_store_id()`. Nunca use a chave
   service role no app.
5. Tudo que precisa ser atômico (estoque, vendas, parcelas) é uma função do Postgres chamada via
   `rpc`, nunca uma sequência de consultas do cliente.
6. Toda Server Action valida a entrada com zod e devolve erros amigáveis em português. Nunca
   mostre o erro bruto do banco para a usuária.
7. Celular primeiro: toda tela precisa funcionar no celular com uma mão. Teste com 375px de
   largura.
8. O modo demonstração precisa continuar funcionando. Todo acesso novo a dados precisa de uma
   implementação no modo demonstração.
9. Regras de negócio que podem ser funções puras ficam em `src/lib/domain` e têm testes no
   Vitest.
10. Trabalhe numa branch a partir da `develop` e abra um PR para a `develop`. Nunca envie direto
    para a `develop` nem para a `main`.

## O que conta como pronto

- `npm run lint`, `npm run build` e `npm test` passam
- Funciona no modo demonstração
- Conferido numa tela do tamanho de um celular
- Migration incluída quando o banco muda, com RLS, e tipos gerados de novo
- Documentação atualizada quando um fluxo, regra ou decisão muda

## Branches e commits

Duas branches fixas:

- `main`: produção. Só recebe a `develop`, por PR, quando uma versão vai para o ar.
- `develop`: integração. Toda branch de trabalho sai dela e volta para ela por PR, com
  **Rebase and merge**.

As duas sempre funcionam. Todo trabalho acontece em branches curtas que saem da `develop`.

### Quando criar uma branch

Pergunta-teste: "se eu abandonar isso, a `develop` continua funcionando?". Se a resposta depende
de a mudança dar certo, crie uma branch.

- Crie branch para: funcionalidade nova (mesmo pequena), correção de bug que precisa ser testada,
  trabalho que leva mais de uma sessão, mudança arriscada (migration do Supabase, refatoração),
  algo urgente enquanto outra tarefa está pela metade.
- Nunca faça commit direto na `main` nem na `develop`; até um erro de digitação passa por branch
  e PR.
- Uma branch por assunto. O critério é "essa mudança faz sentido sozinha?", e não "qual arquivo
  estou mexendo".
  - Bug relacionado à tarefa atual: mesma branch, commit separado.
  - Bug sem relação: nova branch a partir da `develop` atualizada.
  - Branch anterior já integrada: sempre nova branch a partir da `develop` atualizada.
- Branches vivem dias, não semanas. Apague depois do merge (`git branch -d nome`).

Fluxo básico:

```bash
git checkout develop
git pull
git checkout -b fix/21-empty-password-login
# edita, testa
git add -p
git commit -m "fix(login): block submit with empty password"
npm run rebase:develop
git push -u origin fix/21-empty-password-login
# abre o PR para a develop, revisa, "Rebase and merge", apaga a branch
```

### Nome das branches

Sempre em inglês, no formato `tipo/<numero-da-issue>-short-description`, com o mesmo tipo usado
no commit:

| Tipo | Quando usar | Exemplo |
|---|---|---|
| `feat/` | Funcionalidade nova | `feat/14-sales-history-filter` |
| `fix/` | Correção de bug | `fix/21-empty-password-login` |
| `hotfix/` | Correção urgente em produção | `hotfix/30-checkout-freeze` |
| `refactor/` | Reorganizar código sem mudar comportamento | `refactor/25-auth-service` |
| `docs/` | Documentação | `docs/26-setup-guide` |
| `chore/` | Manutenção, dependências, configurações | `chore/27-upgrade-next` |
| `test/` | Testes | `test/28-commission-calculation` |

- Tudo minúsculo, palavras separadas por hífen, sem acento, cedilha ou espaço.
- Específico: `fix/21-empty-password-login`, e não `fix/login`.
- Sem issue (raro), só a descrição: `docs/portuguese-docs-and-conventions`.

### Mensagens de commit

Padrão do projeto: Conventional Commits, em inglês, no imperativo (`add`, `fix`, `remove`; nunca
`fixed` ou `corrigi`). Teste: "If applied, this commit will ..." + a mensagem precisa fazer
sentido.

```
tipo(escopo): descrição curta

Corpo opcional explicando o PORQUÊ da mudança.
O código já mostra o como.

Closes #42
```

- `tipo`: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`.
- `escopo`: opcional, a parte do sistema afetada (`login`, `catalog`, `checkout`, `reseller`).
- Primeira linha com até ~72 caracteres, minúscula depois dos dois-pontos, sem ponto final.
- `Closes #42` no final fecha a issue quando o PR é integrado.

Exemplos:

```
feat(report): add date range filter
fix(login): block submit with empty password
refactor(checkout): extract commission calculation to service
chore: upgrade Next.js
docs: add setup steps to README
```

### Boas práticas

- Um commit = uma mudança lógica, pequena o bastante para ser revertida sem levar outra coisa
  junto.
- Commits pequenos e frequentes; nada de um commit gigante com "várias correções".
- Não misture assuntos: correção de bug e formatação em commits separados.
- Revise antes de fazer o commit (`git diff`, `git add -p`).
- Cada commit deve compilar e passar no lint e nos testes: o Rebase and merge leva cada commit
  para a `develop`.
- Nunca faça commit de segredos (`.env`, chaves do Supabase, senhas) nem de arquivos gerados
  (`node_modules/`, `.next/`, builds).
- Evite mensagens vagas: `update`, `ajustes`, `wip`, `teste`.
- Mantenha a branch atualizada com rebase na `develop`: `npm run rebase:develop`. O script
  reaplica cada commit rodando `npm test` e para no primeiro que quebrar os testes. Depois,
  `git push --force-with-lease`.
- `hotfix/` sai da `main` e volta, por PR, para a `main` e para a `develop`.

### Pull Requests

- `main` e `develop` são protegidas: tudo entra por PR, com o CI (lint, testes, build) passando.
- PRs de trabalho apontam para a `develop` e são integrados com **Rebase and merge**.
- O PR `develop` → `main` é o lançamento de uma versão.
- Se a revisão pedir mudanças ou o CI falhar, corrija na mesma branch; o PR se atualiza sozinho.
- Cada tarefa vira uma issue numerada, referenciada no nome da branch e no `Closes #N` do commit
  ou do PR.
