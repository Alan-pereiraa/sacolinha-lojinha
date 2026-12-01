# Roadmap

> Rascunho. A ordem é uma proposta; reordene como quiser.

## Agora: fundação

### 1. Configurar testes
- Instalar o Vitest, criar o script `npm test` e uma verificação nos PRs (GitHub Actions: lint,
  build, testes).

### 2. Refatoração para inglês (ADR 0001)
Em PRs pequenos, cada um funcionando e pronto para publicar:

1. **Extrair as regras de negócio** para `src/lib/domain`, com testes, já em inglês: cálculo das
   parcelas, lucro, totais do acerto, mensagem de cobrança, validação do endereço da vitrine,
   formatação.
2. **Migration de renomeação do banco**: tabelas, colunas, funções, gatilhos, políticas,
   permissões e valores das restrições (`aberta` → `open`, `fiado` → `tab`, `cartao` → `card`,
   ...) de acordo com o glossário. Remover a versão antiga de `finalizar_venda`, com 4
   parâmetros. Rodar primeiro numa branch do Supabase.
3. **Camada de dados**: `src/lib/data/*` com tipos em camelCase; tipos do Supabase gerados.
4. **Renomear o TypeScript**: arquivos, pastas, componentes, ações, tipos. Separar
   `painel/actions.ts` por funcionalidade. Remover os comentários.
5. **Modo demonstração**: renomear o cliente falso e os dados de exemplo para combinar.
6. **README**: revisar e alinhar com a documentação em `docs/` (continua em português).

### 3. Categorias configuráveis
Necessário para o escopo "qualquer sacola consignada": categorias por loja em vez da lista fixa
de lingerie, com sugestões prontas por segmento (lingerie, roupas, cosméticos, semijoias).

## Em seguida

- Histórico de vendas com filtro por período.
- Avisar a revendedora (e-mail ou WhatsApp) quando faltarem 7 dias para devolver a sacola.
- Gerar etiquetas com código de barras para peças que chegam sem etiqueta.
- Bloquear no caixa peças de sacola fechada (na tela e em `finalize_sale`).
- Transferir peça de sacola fechada para a sacola aberta da mesma empresa.
- Reabrir sacola fechada.
- Máximo de parcelas do Caderninho configurável por loja (1 a 12).
- Aviso no acerto com o valor ainda a receber das vendas no Caderninho.

## Depois

- Avaliar Cache Components (`use cache`) numa prévia da Vercel, medindo a velocidade da vitrine e
  a carga no banco em comparação com o `unstable_cache` (ADR 0007).
- Empresas como clientes pagantes: cadastram peças, montam sacolas, acompanham as revendedoras.
- Planos e cobrança (o produto é grátis por enquanto).
- Testes de ponta a ponta com Playwright no modo demonstração.
- API oficial do WhatsApp (Cloud API) como opção.
