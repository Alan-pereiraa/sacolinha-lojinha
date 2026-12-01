# Roadmap

## Feito

- Refatoração para inglês (ADR 0001): migration `20261129000000_english_names.sql`, `lib/data`,
  `lib/domain`, ações por funcionalidade, cliente do modo demonstração.
- Categorias configuráveis por loja, com sugestões por segmento (migration
  `20261127000000_qualquer_revenda.sql`).
- Vitest com testes de todo o `lib/domain` (tarefa 1).
- CI no GitHub Actions: lint, testes e build em cada PR (tarefa 2).
- Tipos do Supabase gerados e usados em `lib/data` (tarefa 3).

> A `develop` foi criada a partir de `chore/3-supabase-types`, que já contém as tarefas 1 a 3.
> Falta proteger `main` e `develop` no GitHub (parte da tarefa 2).

## v1: primeira versão utilizável

Objetivo: revendedoras de verdade fazem um ciclo inteiro da sacola (receber, cadastrar, vender,
Caderninho, fechar, acertar) no celular, em produção, sem perder dados e sem pedir ajuda. Ainda
sem cobrança.

Cada tarefa é uma issue do GitHub com o mesmo número (tarefa 8 = issue #8, etiqueta `v1`) e
ganha sua própria branch (`feat/8-block-closed-bag-sale`). Tamanho: P (horas), M (um dia), G
(vários dias).

### Fase 1: rede de segurança

| # | Tarefa | Tamanho | Pronto quando |
| --- | --- | --- | --- |
| 1 | Instalar o Vitest e o `npm test`; testar `lib/domain` (parcelas, acerto, mensagem de cobrança, tamanhos, segmentos, slug, contraste da paleta) | M | Os testes passam e cobrem toda função exportada de `lib/domain` |
| 2 | GitHub Actions nos PRs: lint, build, testes; proteger `main` e `develop` | P | Um PR com falha não pode ser integrado |
| 3 | Gerar os tipos do Supabase (`supabase gen types`) e usá-los em `lib/data` | M | Nenhuma conversão de linha escrita à mão em `lib/data` |

### Fase 2: produção

| # | Tarefa | Tamanho | Pronto quando |
| --- | --- | --- | --- |
| 4 | Rodar todas as migrations numa branch do Supabase, testar rápido, depois em produção | M | `/status` verde em produção |
| 5 | Configurações do Supabase em produção: URLs de redirecionamento do login, modelos de e-mail, `cron_hash` em `private.config` | P | Cadastro, confirmação de e-mail e troca de senha funcionam do começo ao fim |
| 6 | Vercel: variáveis de ambiente, domínio, `NEXT_PUBLIC_SITE_URL`; trocar o `sacolinha.app/` fixo no painel e no cadastro pelo domínio configurado | P | Links na tela, nos e-mails e no WhatsApp usam o domínio real |
| 7 | Monitoramento de erros das Server Actions e da rota do cron | P | Um erro inesperado em produção chega até a dona |

### Fase 3: regras já decididas (ver `docs/fluxos.md`)

| # | Tarefa | Tamanho | Pronto quando |
| --- | --- | --- | --- |
| 8 | Bloquear no caixa peças de sacola fechada (`finalize_sale` + mensagem oferecendo a transferência) | P | Um código de sacola fechada não pode ser vendido |
| 9 | Transferir peça de sacola fechada para a sacola aberta da mesma empresa (função do Postgres) | M | O fluxo 5a funciona, inclusive no acerto das duas sacolas |
| 10 | Reabrir sacola fechada | P | As regras de reabertura do fluxo 5 funcionam |
| 11 | Aviso no acerto com o valor ainda a receber das vendas no Caderninho | P | Aviso aparece no acerto e na impressão |
| 12 | Máximo de parcelas do Caderninho por loja (1 a 12) | P | Configuração no Caderninho; o caixa e `finalize_sale` respeitam |

### Fase 4: lacunas que travam o uso diário

| # | Tarefa | Tamanho | Pronto quando |
| --- | --- | --- | --- |
| 13 | Cancelar venda: devolver o estoque, remover as parcelas, recalcular os totais (função do Postgres) | M | Uma venda errada pode ser desfeita pelo painel |
| 14 | Histórico de vendas com filtro por período e totais por forma de pagamento | M | Qualquer venda passada pode ser encontrada e aberta |
| 15 | Busca por nome no caixa, para etiquetas que não leem | P | Uma peça pode ser vendida sem o código de barras |
| 16 | Aviso de prazo de devolução: faixa no painel 7 dias antes do `return_by` | P | Sacolas perto do prazo aparecem em destaque |

### Fase 5: lançamento

| # | Tarefa | Tamanho | Pronto quando |
| --- | --- | --- | --- |
| 17 | Páginas de termos de uso e política de privacidade, com link no cadastro (LGPD) | P | A caixa de aceite do cadastro leva a páginas reais |
| 18 | Excluir conta e exportar meus dados (LGPD) | M | A revendedora consegue fazer os dois pelo painel |
| 19 | Manifesto de web app para instalar o painel na tela inicial do celular | P | "Adicionar à tela inicial" abre o painel em tela cheia |
| 20 | Teste de aceitação em celulares de verdade (Android e iPhone): um ciclo inteiro da sacola em produção | M | O roteiro de `docs/fluxos.md` passa nos dois |

O WhatsApp pela Evolution API (lembretes automáticos e divulgação) é opcional na v1: os links
"Abrir no WhatsApp" funcionam sem servidor. Configurar a Evolution API numa VPS com HTTPS pode
acontecer em paralelo.

### Decisões já tomadas para a v1

- Transferência de peça só para a sacola aberta da mesma empresa (fluxo 5a).
- Um login por loja (`docs/produto.md`).
- Grátis por enquanto; métricas: ciclo completo e vendas por loja (`docs/produto.md`).

## Depois da v1

- Avaliar Cache Components (`use cache`) numa prévia da Vercel, medindo a velocidade da vitrine e
  a carga no banco em comparação com o `unstable_cache` (ADR 0007).
- Empresas como clientes pagantes: cadastram peças, montam sacolas, acompanham as revendedoras.
- Planos e cobrança.
- Lembrar a revendedora por WhatsApp ou e-mail antes do prazo de devolução da sacola.
- Gerar etiquetas com código de barras para peças que chegam sem etiqueta.
- Testes de ponta a ponta com Playwright no modo demonstração.
- API oficial do WhatsApp (Cloud API) como opção.
