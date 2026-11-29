# Sacolinha

Vitrine e sistema de vendas para quem revende qualquer tipo de produto (roupas, camisetas de time,
calçados, semijoias, cosméticos, perfumes…), inclusive com sacola consignada.
Cada revendedora cria a própria loja (white label: nome, logo, cor, fonte e formato das fotos),
cadastra os produtos da sacola (um a um ou bipando a sacola inteira), vende bipando o código de barras da etiqueta e, no fim do ciclo,
recebe pronta a lista do que devolver e o valor a pagar à revendedora. As novidades podem ser
enviadas para o grupo de clientes no WhatsApp.

## Stack

| Parte | Tecnologia |
| --- | --- |
| Frontend | Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4 |
| Design system | [shadcn/ui](https://ui.shadcn.com) (Radix, estilo nova, base neutra) em `src/components/ui`, ícones [Lucide](https://lucide.dev) |
| Banco, login e fotos | Supabase (Postgres + RLS, Auth, Storage) |
| Leitor de código de barras | [`barcode-detector`](https://github.com/Sec-ant/barcode-detector): usa o leitor nativo do navegador quando existe (Chrome/Android) e, no iPhone e no Firefox, o ZXing-C++ compilado em WebAssembly |
| WhatsApp | [Evolution API v2](https://github.com/EvolutionAPI/evolution-api), open source e auto-hospedada |

## Estrutura

O código segue a arquitetura descrita em [`docs/architecture.md`](docs/architecture.md): identificadores em inglês,
textos da tela e URLs em português.

```
src/
  app/                          só rotas: page, layout, loading, route handlers e actions
    page.tsx                    página inicial da Sacolinha
    (auth)/                     login, cadastro em 3 passos, esqueci a senha, confirmação de e-mail
    auth/confirm/route.ts       destino dos links de e-mail
    api/cron/reminders/         lembretes diários do caderninho (Vercel Cron)
    [slug]/                     vitrine pública da loja  →  /mania-store
    [slug]/p/[id]/              página do produto (botão "Quero comprar!" abre o WhatsApp)
    painel/                     área da revendedora (protegida pelo proxy)
      <funcionalidade>/
        page.tsx                Server Component: busca os dados em lib/data e desenha a tela
        actions.ts              Server Actions da funcionalidade (validação com zod)
        *.tsx                   componentes de cliente usados só ali
  components/                   componentes usados por mais de uma tela (ui/ = shadcn)
  lib/
    domain/                     regras de negócio puras, sem I/O (parcelas, acerto, temas, tamanhos…)
    data/                       acesso ao Supabase, um arquivo por entidade; devolve tipos em camelCase
    supabase/                   clientes do Supabase (servidor, navegador, público, proxy) e envio de fotos
    demo/                       cliente falso em memória usado no modo demonstração
    whatsapp/                   cliente da Evolution API
    types.ts                    tipos do domínio (Store, Bag, Product, Sale, Installment…)
  proxy.ts                      renova a sessão e protege /painel
supabase/migrations/            esquema do banco, regras de acesso (RLS) e Storage
docker/evolution/               docker-compose da Evolution API
```

## Modo demonstração

Se `NEXT_PUBLIC_SUPABASE_URL` não estiver configurada (ou com `NEXT_PUBLIC_DEMO=1`), o sistema
roda com uma loja de exemplo (Mania Store: camisas de time, tênis, semijoias e perfumes), vendas e fiados, sem precisar do Supabase.
O login aceita qualquer e-mail e senha. Os dados ficam na memória do servidor e voltam ao
original quando ele reinicia. O envio de fotos fica desligado nesse modo.

Para publicar a demonstração na Vercel pelo terminal:

```bash
npm install
npx vercel --prod          # na primeira vez abre o navegador para entrar na sua conta
```

A Vercel devolve um link `https://sacolinha-xxxx.vercel.app`. Quando o Supabase estiver pronto,
adicione as variáveis em *Project → Settings → Environment Variables* e faça o deploy de novo.

## Como rodar

### 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (o plano grátis serve para começar).
2. Rode todas as migrações de `supabase/migrations/`, em ordem, por um destes caminhos:
   - **CLI** (recomendado): `npx supabase link --project-ref SEU_REF` e depois `npx supabase db push`; ou
   - **SQL Editor** do painel: cole cada arquivo, do mais antigo para o mais novo, e clique em *Run*.
3. Em **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:3000` (em produção, o domínio do site)
   - *Redirect URLs*: adicione `http://localhost:3000/auth/confirm` e `https://SEU-DOMINIO/auth/confirm`
4. Em **Authentication → Providers → Email**, deixe *Confirm email* ligado. Para testar sem
   e-mail, dá para desligar: o cadastro então entra direto no painel.

As migrações criam:

- **Tabelas:** `stores`, `suppliers`, `bags`, `products`, `variants` (tamanho + código de barras + estoque), `sales`, `sale_items` e `installments`.
- **Gatilho de cadastro:** cria a loja, a empresa e a primeira sacola assim que a conta é criada.
- **Função `finalize_sale`:** baixa o estoque e registra a venda numa única transação, sem risco de vender a mesma peça duas vezes.
- **Regras de acesso (RLS):** a vitrine pública lê só peças visíveis; cada vendedora só enxerga e altera os próprios dados.
- **Fotos:** bucket público `fotos`, em que cada loja só grava na própria pasta.

### 2. Variáveis de ambiente

```bash
cp .env.example .env.local
```

Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (em *Project Settings → API*).

Depois de publicar, abra **/status**: a página mostra se cada variável está certa e se a conexão
com o banco funciona (sem nunca exibir o valor das chaves).

### 3. Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000, crie a conta em **Criar minha loja** e cadastre as primeiras peças.

> **Câmera:** o navegador só libera a câmera em `localhost` ou em HTTPS. Para testar o leitor
> no celular durante o desenvolvimento, use `npx next dev --experimental-https` e acesse pelo
> IP do computador, ou publique na Vercel.

## WhatsApp (Evolution API)

A Evolution API é um servidor que conecta um número de WhatsApp como se fosse o WhatsApp Web
(lendo um QR code). Ela precisa ficar ligada o tempo todo, então **não roda na Vercel**: use uma
VPS pequena (1 GB de RAM basta), Railway, Render ou um computador que fique ligado.

```bash
cd docker/evolution
cp .env.example .env        # troque AUTHENTICATION_API_KEY e as senhas
docker compose up -d
```

Depois coloque no `.env.local` do Next.js:

```
EVOLUTION_API_URL=http://SEU-SERVIDOR:8080
EVOLUTION_API_KEY=a mesma AUTHENTICATION_API_KEY
NEXT_PUBLIC_SITE_URL=https://seu-dominio   # vai nos links das mensagens
```

No painel, em **Divulgar**:

1. Gere o QR code e leia pelo WhatsApp do celular, em *Aparelhos conectados*.
2. Escolha o grupo.
3. Marque as peças que quer divulgar.

Cada peça vai como uma mensagem com foto, tamanhos disponíveis, preço e o link da peça na vitrine.

**Riscos:**

- **Conexão não oficial:** a conexão `WHATSAPP-BAILEYS` usa o protocolo do WhatsApp Web e não é oficial. O código da Evolution API é legal e open source, mas automatizar envios vai contra os termos do WhatsApp, e o número pode ser bloqueado se mandar demais.
- **O que o sistema já faz para reduzir o risco:** limita a 15 peças por envio e espera de 3 a 7 segundos entre as mensagens.
- **O que vale fazer:** usar o número da loja (não o pessoal) e mandar para grupos em que as clientes entraram por vontade própria, poucas vezes por semana.
- **Caminho oficial:** se um dia precisar dele, a própria Evolution API também aceita a WhatsApp Cloud API da Meta (paga por conversa).

## Caderninho e cobrança automática

Na tela **Vender**, a forma de pagamento **Caderninho** pede o nome e o WhatsApp de quem vai pagar
(só daquela venda, sem cadastro de cliente) e divide em 1 a 6 parcelas. O vencimento pode ser:

- **uma data escolhida** — a 1ª parcela nessa data e as outras a cada mês; ou
- **até o fechamento da sacola** — as parcelas são distribuídas até o prazo de devolução.

A tela **Caderninho** mostra quem deve, o que está atrasado e permite marcar *Recebi*, mudar a data,
abrir o WhatsApp com a cobrança pronta (funciona sem servidor) ou *Cobrar agora* (com a Evolution API).
Ali também se configura: lembrete X dias antes, no dia, repetição depois de vencida, limite de lembretes,
chave Pix e o texto da mensagem (com `{nome}`, `{valor}`, `{situacao}`…).

**Lembretes automáticos** saem uma vez por dia, por volta das 9h (Vercel Cron, `vercel.json`):

1. Gere um segredo longo e coloque na Vercel como `CRON_SECRET` (tipo *Secret*).
2. Guarde no banco só o hash dele (SQL Editor do Supabase):
   ```sql
   insert into private.config (key, value)
   values ('cron_hash', encode(extensions.digest('SEU_CRON_SECRET', 'sha256'), 'hex'))
   on conflict (key) do update set value = excluded.value;
   ```
3. Conecte o WhatsApp da loja em **Divulgar** (precisa da Evolution API no ar).

No plano Hobby a Vercel roda o agendamento uma vez por dia, em algum momento dentro da hora marcada.

## Várias empresas e vitrine personalizável

- **Empresas**: cada revendedora cadastra as empresas que passam sacola para ela (nome, % de lucro e prazo padrão). Pode haver **uma sacola aberta por empresa** ao mesmo tempo.
- Cada peça pertence a uma sacola. Na venda, o lucro é calculado **peça a peça** com o % da sacola dela, então uma venda pode misturar empresas. No Caderninho, "até o fechamento da sacola" usa o prazo mais curto entre as sacolas das peças.
- O acerto é por sacola, com o nome da empresa.
- **Minha loja**: cor livre (com ajuste automático de contraste), textos da vitrine (`*palavra*` vira itálico na cor da loja), seções ligáveis e reordenáveis (destaque, vantagens, peças, sobre mim, WhatsApp), até 4 vantagens, Instagram e TikTok. Prévia ao vivo ao lado do formulário.
- Migração: `supabase/migrations/20261120000000_empresas_e_personalizacao.sql`.

> Em produção, rode uma vez no SQL Editor do Supabase (troca o índice antigo de "uma sacola aberta por loja"):
> ```sql
> drop index if exists public.sacolas_uma_aberta;
> ```

## Qualquer revenda: tamanho opcional, categorias livres e cadastro rápido

- **Segmento da loja** (roupas, calçados, lingerie, semijoias, acessórios, cosméticos, variados): escolhido no cadastro e em **Minha loja**. Define as categorias sugeridas e se os produtos novos começam com ou sem tamanho.
- **Tamanho opcional**: produto "Sem tamanho" tem só código de barras e quantidade (no banco a variante fica com tamanho `Único`, que o app nunca mostra). "Com tamanhos" tem grades prontas (P ao GG, 36 ao 46, calçados, aro…).
- **Categorias livres**: cada loja edita a própria lista; dá para criar uma categoria nova direto no cadastro do produto.
- **Cadastro rápido**: *Bipar a sacola inteira* (etiqueta repetida soma na quantidade; códigos já cadastrados ganham estoque; mesmo nome + preço + categoria com tamanhos diferentes viram um produto só), *Salvar e cadastrar outro*, *Duplicar produto* e foto direto pela câmera.
- **Visual**: painel, login e página inicial com o tema neutro do shadcn/ui. A vitrine continua personalizável (cores, letras e formato); a paleta da loja alimenta os tokens do shadcn (`--primary`, `--border`, `--radius`…), então os componentes seguem a cara de cada loja.
- Migração: `supabase/migrations/20261127000000_qualquer_revenda.sql`.

## Nomes em inglês no banco e no código

A migração `supabase/migrations/20261129000000_english_names.sql` renomeia tabelas, colunas, funções, gatilhos,
índices e políticas para inglês (veja `docs/glossary.md`) e traduz os valores guardados (status da sacola,
forma de pagamento, tema, letra, formato, segmento e seções da vitrine). O bucket de fotos continua `fotos`,
porque as URLs das fotos já salvas apontam para ele.

> **Ordem do deploy:** o código novo só funciona com o banco migrado, e o código antigo para de funcionar
> depois da migração. Rode a migração e publique o código na Vercel em seguida, no mesmo momento.
> Teste antes numa branch do Supabase, se possível.

### Componentes (shadcn/ui)

Para adicionar um componente: `npx shadcn@latest add <nome>`. O CLI baixa de `ui.shadcn.com` e às vezes adiciona o pacote `cn` e importa `cn` de `"cn"`; neste projeto o `cn` fica em `@/lib/utils` (clsx + tailwind-merge), então troque o import e remova o pacote.

## Deploy

- **Next.js:** Vercel. Importe o repositório e configure as mesmas variáveis do `.env.local`.
- **Supabase:** já fica na nuvem.
- **Evolution API:** na VPS. Se a Vercel precisar acessá-la pela internet, coloque HTTPS na frente (Caddy ou Nginx).

## Como funciona o ciclo da sacola

1. **Cadastro:** a vendedora informa quando recebeu a sacola, o prazo para devolver e o % de lucro.
2. **Peças:** cada peça cadastrada entra na sacola aberta. Cada tamanho tem o código de barras da etiqueta e a quantidade.
3. **Venda:** bipar a etiqueta adiciona a peça. Na hora de finalizar, a função `finalize_sale` confere e baixa o estoque.
4. **Fiado:** fica em "A receber" até ela marcar *Recebi*.
5. **Fechar a sacola:**
   - as peças restantes saem da vitrine;
   - a tela de **acerto** mostra o que devolver e quanto pagar à revendedora (total vendido − lucro), e pode ser impressa.

## Próximos passos sugeridos

- Histórico completo de vendas com filtro por período.
- Avisar a vendedora (e-mail ou WhatsApp) quando faltarem 7 dias para devolver a sacola.
- Gerar etiquetas com código de barras para peças que vierem sem etiqueta.
- Planos e cobrança para revender o sistema a outras vendedoras.
