@AGENTS.md

# Sacolinha

Vitrine e sistema de vendas para revendedoras que trabalham com sacola consignada. Cada
revendedora tem uma loja white label, cadastra as peças da sacola, vende bipando o código de
barras e, no fim do ciclo, recebe pronto o acerto com a empresa.

Leia antes de trabalhar:

- `docs/product.md`: para quem é, o que faz e o que não faz
- `docs/glossary.md`: termos do negócio e seus nomes no código (obrigatório para dar nomes)
- `docs/flows.md`: fluxos de uso e suas regras de negócio
- `docs/architecture.md`: camadas, fluxo de dados, banco, integrações
- `docs/conventions.md`: como o código é escrito neste repositório
- `docs/decisions/`: decisões já tomadas; não desfaça nenhuma sem um novo ADR
- `docs/roadmap.md`: o que vem a seguir

## Comandos

```bash
npm install
npm run dev          # http://localhost:3000, modo demonstração quando NEXT_PUBLIC_SUPABASE_URL está vazia
npm run lint
npm run build
npm test             # Vitest, testes unitários de src/lib/domain
npx supabase db push # aplica as migrations no projeto vinculado
npm run db:types     # gera de novo src/lib/supabase/database.types.ts depois de uma migration
```

## Regras inegociáveis

1. Nomes no código, nomes de arquivos, tabelas e colunas em inglês. Textos para a usuária em
   português do Brasil. Use os nomes do `docs/glossary.md`.
2. Nenhum comentário no código. A intenção fica clara pelos nomes e por funções pequenas. O
   "porquê" vai na mensagem de commit, na descrição do PR ou em um ADR.
3. Mensagens de commit, descrições de PR e documentação em inglês.
4. Toda tabela tem RLS ligado, com políticas restritas a `my_store_id()`. Nunca use a chave
   service role no app.
5. Tudo que precisa ser atômico (estoque, vendas, parcelas) é uma função do Postgres chamada via
   `rpc`, nunca uma sequência de consultas do cliente.
6. Toda Server Action valida a entrada com zod e devolve erros amigáveis em português. Nunca
   mostre erros crus do banco para a usuária.
7. Mobile first: toda tela precisa funcionar no celular, com uma mão só. Teste com 375px de largura.
8. O modo demonstração precisa continuar funcionando. Todo acesso novo a dados precisa de uma
   implementação demo.
9. Regras de negócio que podem ser funções puras ficam em `src/lib` e têm testes com Vitest.
10. Trabalhe em uma branch e abra um PR. Nunca faça push direto na `main`.

## Definição de pronto

- `npm run lint`, `npm run build` e `npm test` passam
- Funciona no modo demonstração
- Conferido numa tela do tamanho de um celular
- Migration nova incluída quando o esquema muda, com RLS
- Documentação atualizada quando um fluxo, regra ou decisão muda

## Branches e commits

A `main` sempre funciona. Todo trabalho acontece em branches curtas que voltam para a `main` por Pull Request.

### Quando criar uma branch

Pergunta-teste: "se eu abandonar isso, a `main` continua funcionando?". Se a resposta depende de a mudança dar certo, crie uma branch.

- Crie branch para: funcionalidade nova (mesmo pequena), correção de bug que precisa ser testada, trabalho que leva mais de uma sessão, mudança arriscada (migração do Supabase, refatoração), algo urgente enquanto outra tarefa está pela metade.
- Commit direto na `main` só para coisas mínimas (typo, README, um texto), e só enquanto houver uma pessoa trabalhando no projeto.
- Uma branch por assunto. O critério é "essa mudança faz sentido sozinha?", não "qual arquivo estou mexendo".
  - Bug relacionado à tarefa atual: mesma branch, commit separado.
  - Bug sem relação: nova branch a partir da `main` atualizada.
  - Branch anterior já mergeada: sempre nova branch a partir da `main` atualizada.
- Branches vivem dias, não semanas. Apague depois do merge (`git branch -d nome`).

Fluxo básico:

```bash
git checkout main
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
- Mantenha a branch atualizada com a `main` (`git pull origin main` ou `git rebase main`).

### Pull Requests

- A `main` deve ser protegida: tudo entra por PR, com CI (lint, build, testes) passando.
- Se a revisão pedir mudanças ou o CI falhar, corrija na mesma branch; o PR se atualiza sozinho.
- Cada tarefa vira uma issue numerada, referenciada no nome da branch e no `Closes #N` do commit/PR.
