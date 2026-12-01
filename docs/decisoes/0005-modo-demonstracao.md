# 0005. Modo demonstração sem Supabase

- Situação: aceita
- Data: 2026-11-16

## Contexto

O app precisa ser fácil de mostrar para possíveis revendedoras e de rodar localmente sem
configurar o Supabase.

## Decisão

Quando `NEXT_PUBLIC_SUPABASE_URL` está vazia ou `NEXT_PUBLIC_DEMO=1`, o app usa um cliente falso
do Supabase, em memória, com uma loja de exemplo. O login aceita qualquer e-mail e senha; os
dados voltam ao original quando o servidor reinicia; o envio de fotos fica desligado.

## Consequências

- Demonstrações e desenvolvimento local sem nenhuma configuração.
- Toda consulta ou RPC nova precisa ser suportada pelo cliente falso. Isso é um custo de
  manutenção e uma fonte de diferenças; mantenha o cliente falso pequeno e coberto pelos mesmos
  testes das regras de negócio.
