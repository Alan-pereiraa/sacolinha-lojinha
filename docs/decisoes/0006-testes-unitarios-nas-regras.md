# 0006. Testes unitários só nas regras de negócio

- Situação: aceita
- Data: 2026-11-28

## Contexto

O projeto não tem testes automatizados. Os erros mais caros estão em dinheiro e datas: lucro,
acerto, parcelas e lembretes.

## Decisão

Usar o Vitest para testes unitários das funções puras em `src/lib/domain`. Sem testes de
componentes nem de ponta a ponta por enquanto.

## Consequências

- As regras de negócio precisam ser extraídas para funções puras para poderem ser testadas.
- Problemas na interface só são pegos no teste manual na prévia da Vercel.
- Reavaliar testes de ponta a ponta (Playwright no modo demonstração) quando os fluxos
  principais estabilizarem.
