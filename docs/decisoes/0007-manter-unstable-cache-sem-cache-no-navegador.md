# 0007. Manter `unstable_cache`, sem biblioteca de cache no navegador

- Situação: aceita
- Data: 2026-12-01

## Contexto

A vitrine guarda em cache as consultas ao Supabase com `unstable_cache`, com etiquetas por loja
apagadas pelas ações do painel com `updateTag`. O Next.js 16 recomenda Cache Components
(`use cache`). O Supabase não guarda o resultado das consultas. Opções avaliadas:

- `use cache` com o armazenamento padrão: guarda na memória de cada servidor. Na Vercel
  (serverless), as anotações normalmente não são compartilhadas entre servidores e se perdem a
  cada deploy. Ligar `cacheComponents` também muda as regras de renderização do app inteiro.
- `use cache: remote` com Redis: compartilhado, mas exige Cache Components, um handler próprio e
  um serviço pago a mais.
- Redis (Upstash) na mão: compartilhado, mas o controle das etiquetas precisa ser escrito e
  mantido.
- TanStack Query: cache no navegador; repete o que Server Components, Server Actions e
  `staleTimes` já fazem, coloca mais JavaScript no celular e cria dois caches para manter
  sincronizados.

## Decisão

- Manter o `unstable_cache` para os dados da vitrine durante a refatoração para inglês (só
  renomear).
- Não adotar Cache Components agora. Avaliar depois numa prévia da Vercel, com medições.
- Sem Redis por enquanto.
- Sem biblioteca de dados no navegador por padrão. Use `useOptimistic` para resposta
  instantânea.

## Consequências

- O cache continua compartilhado entre os servidores e sobrevive aos deploys na Vercel, sem
  serviços novos.
- Usa uma API que o Next.js trata como do modelo anterior; a migração é opcional e pode ser feita
  depois.
- Se o app sair da Vercel, o Data Cache deixa de existir e esta decisão precisa ser revista (o
  Redis passa a ser a opção provável).
