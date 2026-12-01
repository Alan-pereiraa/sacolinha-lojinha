# Registros de decisão (ADRs)

Um arquivo por decisão que é cara de desfazer ou que alguém poderia ficar tentado a desfazer.

Nome do arquivo: `NNNN-titulo-curto.md`. Nunca altere a decisão de um ADR aceito; escreva um novo
que o substitua.

Modelo:

```markdown
# NNNN. Título

- Situação: proposta | aceita | substituída pela NNNN
- Data: AAAA-MM-DD

## Contexto
Quais forças estão em jogo.

## Decisão
O que escolhemos.

## Consequências
O que fica mais fácil e o que fica mais difícil.
```

| ADR | Título | Situação |
| --- | --- | --- |
| [0001](0001-codigo-em-ingles-interface-em-portugues.md) | Código em inglês, interface em português | aceita |
| [0002](0002-evolution-api-para-whatsapp.md) | Evolution API para o WhatsApp | aceita |
| [0003](0003-barcode-detector.md) | `barcode-detector` para ler códigos | aceita |
| [0004](0004-supabase-rls-e-rpc.md) | Supabase com RLS e RPC para gravações atômicas | aceita |
| [0005](0005-modo-demonstracao.md) | Modo demonstração sem Supabase | aceita |
| [0006](0006-testes-unitarios-nas-regras.md) | Testes unitários só nas regras de negócio | aceita |
| [0007](0007-manter-unstable-cache-sem-cache-no-navegador.md) | Manter `unstable_cache`, sem biblioteca de cache no navegador | aceita |
