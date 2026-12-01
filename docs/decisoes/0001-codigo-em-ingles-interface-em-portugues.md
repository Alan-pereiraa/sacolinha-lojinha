# 0001. Código em inglês, interface em português

- Situação: aceita
- Data: 2026-11-28

## Contexto

A primeira versão foi escrita toda em português: nomes no código, tabelas, colunas, comentários
e commits. O produto é brasileiro e a interface precisa continuar em português, mas a base de
código vai crescer e ser trabalhada com assistentes de IA e, talvez, outras pessoas
desenvolvedoras.

## Decisão

- Todos os nomes no código, nomes de arquivos, tabelas, colunas e funções SQL ficam em inglês,
  seguindo o `docs/glossario.md`.
- Os textos da interface e as URLs que a usuária vê continuam em português do Brasil.
- A documentação (`docs/`, `CLAUDE.md`, ADRs) fica em português.
- Nomes de branch, mensagens de commit e descrições de PR ficam em inglês.
- Nenhum comentário no código.
- O código e o banco que já existem são refatorados agora, num esforço planejado (ver roadmap),
  e não aos poucos.

## Consequências

- Um único vocabulário em todo lugar, amarrado ao glossário.
- A refatoração mexe em todos os arquivos e precisa de uma migration de renomeação no banco; deve
  ser feita em PRs pequenos e revisáveis, testada no modo demonstração e numa branch do Supabase
  antes da produção.
- Renomear tabelas e colunas em produção exige cuidado com as políticas de RLS, funções,
  gatilhos, políticas do Storage e permissões que citam os nomes antigos.
