@AGENTS.md

# Sacolinha

## Idioma

- Tudo o que é lido por pessoas fica em **português do Brasil**: textos da interface, README,
  documentação, issues, pull requests e mensagens de commit.
- O código (nomes de tabelas, colunas, funções, variáveis, arquivos e branches) fica em **inglês**.
  Ao citar código dentro de um texto em português, mantenha o nome original entre crases.

## Issues

Toda issue nova é escrita em português e segue este modelo:

```markdown
Roteiro v1 · Fase <n> · Tarefa <n> · Tamanho: <P|M|G>

## Por quê
O problema de hoje e por que ele importa para a revendedora (1 a 3 frases).

## Escopo
- O que entra na tarefa, com caminhos de arquivo, tabelas e funções entre crases.
- Pontos de decisão em aberto, quando houver ("Decidir ...", "registrar em um ADR").

## Pronto quando
- O resultado observável que encerra a issue.

Branch sugerida: `<tipo>/<issue>-<descricao-em-ingles>`
```

- **Título:** frase curta em português, começando por verbo no infinitivo quando for uma ação
  (ex.: "Reabrir uma sacola fechada", "Bloquear a venda de peças de sacolas fechadas").
- **Tamanho:** `P` (pequeno), `M` (médio) ou `G` (grande).
- **Dependências:** escreva "Depende do #N" no fim do corpo.
- **Branch sugerida:** prefixo `feature/`, `fix/`, `chore/`, `test/` ou `docs/`, seguido do
  número da issue e de uma descrição curta em inglês com hífens.
- **Labels:** `v1`, a label da fase (`phase 1: safety net` … `phase 5: launch`) e, quando couber,
  `bug` ou `enhancement`.
- **Vocabulário:** use os termos do produto — sacola, peça, revendedora, cliente, fornecedor,
  caixa, acerto, vitrine, painel, Caderninho (vendas a prazo), parcela.
