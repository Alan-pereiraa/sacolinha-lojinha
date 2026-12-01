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
npm run dev          # http://localhost:3000, modo demonstração quando NEXT_PUBLIC_SUPABASE_URL está vazia
npm run lint
npm run build
npm test             # Vitest (ver roadmap: ainda não configurado)
npx supabase db push # aplica as migrations no projeto vinculado
```

## Regras inegociáveis

1. Nomes no código, nomes de arquivos, tabelas e colunas em inglês. Textos para a usuária em
   português do Brasil. Use os nomes do `docs/glossario.md`.
2. Nenhum comentário no código. A intenção fica clara pelos nomes e por funções pequenas. O
   "porquê" vai na mensagem de commit, na descrição do PR ou em um ADR.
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
10. Trabalhe numa branch e abra um PR. Nunca envie direto para a `main`.

## O que conta como pronto

- `npm run lint`, `npm run build` e `npm test` passam
- Funciona no modo demonstração
- Conferido numa tela do tamanho de um celular
- Migration incluída quando o banco muda, com RLS
- Documentação atualizada quando um fluxo, regra ou decisão muda
