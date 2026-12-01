# 0004. Supabase com RLS e RPC para gravações atômicas

- Situação: aceita
- Data: 2026-11-15

## Contexto

Uma equipe pequena precisa de login, banco relacional, armazenamento de arquivos e isolamento
entre lojas, sem manter servidores.

## Decisão

- Supabase para Postgres, Auth e Storage.
- Isolamento entre lojas por Row Level Security em todas as tabelas, a partir de
  `my_store_id()`.
- O app usa só a chave anon/publishable.
- Operações que precisam ser atômicas ou que precisam contornar o RLS de forma controlada
  (finalizar venda, criar a loja no cadastro, consultas de lembretes do cron) são funções do
  Postgres.

## Consequências

- Um erro no código do app não vaza dados de outra loja, desde que as políticas estejam certas;
  as políticas precisam ser revisadas em toda migration.
- Parte da lógica de negócio fica no SQL e precisa continuar coerente com o TypeScript (ex.:
  datas das parcelas).
