/*
 * Seções da vitrine. Componentes puros (sem estado e sem dados do servidor):
 * a página pública e a prévia do editor usam exatamente os mesmos.
 */
import Link from "next/link";
import type { Conteudo } from "@/lib/conteudo";
import type { Loja, Produto, SecaoId } from "@/lib/tipos";
import { categoriasDaLoja, nomeCategoria } from "@/lib/tipos";
import { brl } from "@/lib/formatar";
import { POR_PAGINA } from "@/lib/cache";
import { miniatura } from "@/lib/fotos";
import { ehUnico, ordenarTamanhos } from "@/lib/tamanhos";
import { FotoPeca } from "@/components/peca";
import { IconeBusca, IconeCaixa, IconeChat, IconeInstagram, IconePin } from "@/components/icones";
import { TituloLoja } from "@/components/titulo-loja";
import { Button } from "@/components/ui/button";

type Base = { loja: Loja; conteudo: Conteudo; fonte: string; formatoFoto: string; whats: string | null; compacto?: boolean };

export function AvisoTopo({ texto }: { texto: string }) {
  if (!texto) return null;
  return <div className="bg-primary px-4 py-2.5 text-center text-[13px] font-medium text-white">{texto}</div>;
}

/** Topo estilo perfil: capa, foto da loja sobreposta, nome, cidade, bio e botões. */
export function PerfilLoja({
  loja,
  conteudo,
  fonte,
  whats,
  totalPecas,
}: {
  loja: Loja;
  conteudo: Conteudo;
  fonte: string;
  whats: string | null;
  totalPecas: number;
}) {
  const bio = conteudo.sobre_texto || conteudo.destaque_texto;
  return (
    <section aria-label={loja.nome} className="mx-auto max-w-[1240px] sm:px-6">
      <div className="relative h-44 overflow-hidden bg-primary sm:h-72 sm:rounded-b-xl lg:h-80">
        {loja.capa_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={loja.capa_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div aria-hidden="true" className="absolute inset-0">
            <span className="absolute -top-16 -left-10 size-64 rounded-full bg-card/10" />
            <span className="absolute -right-12 -bottom-24 size-80 rounded-full bg-card/10" />
            <span className="absolute top-8 right-1/3 size-24 rounded-full bg-card/10" />
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-4 border-b border-border bg-card px-5 pb-5 sm:flex-row sm:items-end sm:gap-6 sm:rounded-b-xl sm:border-0 sm:bg-transparent sm:px-8 sm:pb-6">
        <div className="relative z-10 -mt-16 shrink-0 rounded-full bg-card p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.08)] sm:-mt-20">
          {loja.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={loja.logo_url} alt="" className="size-28 rounded-full object-cover sm:size-40" />
          ) : (
            <span className={`flex size-28 items-center justify-center rounded-full bg-muted text-5xl text-primary sm:size-40 sm:text-6xl ${fonte}`}>
              {loja.nome.trim()[0]?.toUpperCase()}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center sm:items-start sm:pb-2 sm:text-left">
          <h1 className={`text-3xl leading-tight not-italic sm:text-[40px] ${fonte}`}>{loja.nome}</h1>
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground sm:justify-start">
            {loja.cidade && (
              <span className="inline-flex items-center gap-1">
                <IconePin tamanho={16} />
                {loja.cidade}
              </span>
            )}
            <span>
              <strong className="text-foreground">{totalPecas}</strong> {totalPecas === 1 ? "produto" : "produtos"}
            </span>
          </p>
          {bio && <p className="line-clamp-2 max-w-xl text-[15px] text-muted-foreground">{bio}</p>}
        </div>

        <div className="flex w-full gap-2.5 sm:w-auto sm:pb-2">
          {whats && (
            <Button asChild className="flex-1 sm:flex-none"><a href={whats} target="_blank" rel="noopener">
              <IconeChat tamanho={18} /> WhatsApp
            </a></Button>
          )}
          {loja.instagram && (
            <Button asChild variant="outline" className="flex-1 sm:flex-none"><a
              href={`https://instagram.com/${loja.instagram}`}
              target="_blank"
              rel="noopener"
              aria-label={`Instagram @${loja.instagram}`}
              
            >
              <IconeInstagram tamanho={18} /> <span className="sm:hidden lg:inline">Instagram</span>
            </a></Button>
          )}
        </div>
      </div>
    </section>
  );
}

function SecaoDestaque({ loja, conteudo, fonte }: Base) {
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-xl bg-muted px-6 py-6 sm:px-10 sm:py-8">
        <div className="relative flex min-w-0 flex-[1_1_320px] flex-col gap-2">
          {conteudo.destaque_etiqueta && <span className="text-xs font-bold tracking-[0.16em] text-primary uppercase">{conteudo.destaque_etiqueta}</span>}
          <h2 className={`text-2xl leading-tight not-italic sm:text-3xl ${fonte}`}>
            <TituloLoja texto={conteudo.destaque_titulo} />
          </h2>
        </div>
        <Button asChild className="relative"><a href={`/${loja.slug}#novidades`}>
          {conteudo.destaque_botao}
        </a></Button>
      </div>
    </section>
  );
}

function SecaoVantagens({ conteudo }: Base) {
  if (conteudo.vantagens.length === 0) return null;
  return (
    <section aria-label="Vantagens" className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:gap-3">
        {conteudo.vantagens.map((v) => (
          <li key={v.titulo} className="flex items-center gap-3 rounded-xl bg-card px-3.5 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
              <IconeCaixa tamanho={18} />
            </span>
            <span className="flex min-w-0 flex-col">
              <strong className="text-[13px] leading-tight sm:text-sm">{v.titulo}</strong>
              {v.texto && <span className="hidden text-xs text-muted-foreground sm:block">{v.texto}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CardProduto({ p, novo }: { p: Produto; novo: boolean }) {
  const disponiveis = ordenarTamanhos((p.variantes ?? []).filter((v) => v.estoque > 0));
  const estoque = disponiveis.reduce((a, v) => a + v.estoque, 0);
  const tamanhos = disponiveis.filter((v) => !ehUnico(v.tamanho)).map((v) => v.tamanho);
  return (
    <>
      <div className="relative">
        <FotoPeca foto={miniatura(p.fotos[0])} categoria={p.categoria} alt={p.nome} className="aspect-square w-full" fundo="bg-muted" tamanhoIlustracao={72} />
        {novo && <span className="absolute top-2 left-2 rounded-sm bg-primary px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">Novo</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <span className="line-clamp-2 min-h-[2.5em] text-[13px] leading-[1.25] sm:text-sm">{p.nome}</span>
        <span className="text-lg leading-tight font-bold text-foreground sm:text-xl">{brl(p.preco)}</span>
        <span className="mt-auto flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground sm:text-xs">
          {tamanhos.length > 0 && <span className="truncate">Tam. {tamanhos.join(" · ")}</span>}
          {estoque === 1 && <span className="font-semibold text-primary">Última unidade</span>}
        </span>
      </div>
    </>
  );
}

type ItemResumo = { id: string; categoria: string; criado_em?: string | null };

function ItemPagina({ url, children, rotulo }: { url: string | null; children: React.ReactNode; rotulo?: string }) {
  const classe = "flex h-10 min-w-10 items-center justify-center rounded-lg bg-card px-3 text-sm font-semibold";
  return url ? (
    <Link href={url} aria-label={rotulo} className={`${classe} hover:bg-muted`}>
      {children}
    </Link>
  ) : (
    <span className={classe}>{children}</span>
  );
}

/** Números de página no estilo dos marketplaces: 1 … 4 5 [6] 7 8 … 20 */
function Paginacao({ pagina, paginas, href, ativo }: { pagina: number; paginas: number; href: (n: number) => string; ativo: boolean }) {
  const numeros = [...new Set([1, pagina - 2, pagina - 1, pagina, pagina + 1, pagina + 2, paginas])]
    .filter((n) => n >= 1 && n <= paginas)
    .sort((a, b) => a - b);
  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-1.5 pt-3">
      {pagina > 1 && (
        <ItemPagina url={ativo ? href(pagina - 1) : null} rotulo="Página anterior">
          ‹ Anterior
        </ItemPagina>
      )}
      {numeros.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - numeros[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          {n === pagina ? (
            <span aria-current="page" className="flex h-10 min-w-10 items-center justify-center rounded-lg bg-primary px-3 text-sm font-bold text-white">
              {n}
            </span>
          ) : (
            <ItemPagina url={ativo ? href(n) : null} rotulo={`Página ${n}`}>
              {n}
            </ItemPagina>
          )}
        </span>
      ))}
      {pagina < paginas && (
        <ItemPagina url={ativo ? href(pagina + 1) : null} rotulo="Próxima página">
          Próxima ›
        </ItemPagina>
      )}
    </nav>
  );
}

function SecaoNovidades({
  loja,
  conteudo,
  fonte,
  produtos,
  resumo,
  total,
  pagina,
  categoria,
  busca,
  linkProduto,
}: Base & { produtos: Produto[]; resumo: ItemResumo[]; total: number; pagina: number; categoria: string | null; busca: string; linkProduto: boolean }) {
  const todos = resumo;
  // Categorias que têm produtos: primeiro na ordem que a loja definiu, depois as demais
  const ordem = categoriasDaLoja(loja);
  const pos = (c: string) => (ordem.indexOf(c) >= 0 ? ordem.indexOf(c) : ordem.length);
  const categoriasComPecas = [...new Set(todos.map((p) => p.categoria))]
    .sort((a, b) => pos(a) - pos(b) || nomeCategoria(a).localeCompare(nomeCategoria(b), "pt-BR"))
    .map((c) => ({ id: c as string | null, nome: nomeCategoria(c) }));
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  // "Novo": chegou até 7 dias antes da peça mais recente (só marca se nem todas forem novas)
  const semanaPassada = Date.parse(todos[0]?.criado_em ?? "") - 7 * 86_400_000;
  const ehNovo = (p: { criado_em?: string | null }) => Date.parse(p.criado_em ?? "") >= semanaPassada;
  const marcarNovos = todos.some((p) => !ehNovo(p));
  const href = (cat: string | null, pag = 1, comBusca = true) => {
    const q = new URLSearchParams({
      ...(cat ? { cat } : {}),
      ...(busca && comBusca ? { q: busca } : {}),
      ...(pag > 1 ? { pagina: String(pag) } : {}),
    }).toString();
    return `/${loja.slug}${q ? `?${q}` : ""}#novidades`;
  };
  return (
    <section id="novidades" className="mx-auto flex max-w-[1240px] scroll-mt-4 flex-col gap-3 px-3 sm:gap-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className={`text-2xl not-italic sm:text-3xl ${fonte}`}>
          <TituloLoja texto={conteudo.novidades_titulo} />
        </h2>
        {linkProduto ? (
          <form action={`/${loja.slug}#novidades`} role="search" className="relative w-full sm:w-80">
            {categoria && <input type="hidden" name="cat" value={categoria} />}
            <label htmlFor="busca-vitrine" className="sr-only">
              Buscar nesta loja
            </label>
            <input
              id="busca-vitrine"
              name="q"
              defaultValue={busca}
              placeholder="Buscar nesta loja"
              className="h-11 w-full rounded-lg border border-border bg-card pr-12 pl-4 text-[15px] outline-none focus:border-primary"
            />
            <button aria-label="Buscar" className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-lg bg-primary text-white">
              <IconeBusca tamanho={18} />
            </button>
          </form>
        ) : (
          <div className="flex h-11 w-full items-center rounded-lg border border-border bg-card pl-4 text-[15px] text-muted-foreground sm:w-80">Buscar nesta loja</div>
        )}
      </div>

      {categoriasComPecas.length > 1 && (
        <nav aria-label="Categorias" className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: null as string | null, nome: "Todos" }, ...categoriasComPecas].map((c) => {
            const on = c.id === categoria;
            return (
              <Link
                key={c.nome}
                href={href(c.id)}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex h-9 shrink-0 items-center rounded-lg border px-4 text-sm font-semibold ${on ? "border-primary bg-primary text-white" : "border-border bg-card"}`}
              >
                {c.nome}
              </Link>
            );
          })}
        </nav>
      )}

      <p className="px-1 text-sm text-muted-foreground">
        {busca ? (
          <>
            Resultados para <strong className="text-foreground">“{busca}”</strong>:{" "}
          </>
        ) : null}
        {total} {total === 1 ? "produto" : "produtos"}
        {paginas > 1 && <> · página {pagina} de {paginas}</>}
        {busca && (
          <>
            {" "}
            ·{" "}
            <Link href={href(categoria, 1, false)} scroll={false} className="font-semibold text-primary">
              limpar busca
            </Link>
          </>
        )}
      </p>

      {produtos.length === 0 ? (
        <p className="rounded-xl border-[1.5px] border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          {busca
            ? "Nada encontrado com esse nome. Tente outra palavra ou me chama no WhatsApp."
            : "Os produtos novos chegam em breve. Me chama no WhatsApp para saber antes!"}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5">
          {produtos.map((p) => {
            const novo = marcarNovos && ehNovo(p);
            const classe =
              "flex h-full flex-col overflow-hidden rounded-xl bg-card shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.10)]";
            return (
              <li key={p.id}>
                {linkProduto ? (
                  <Link href={`/${loja.slug}/p/${p.id}`} className={classe}>
                    <CardProduto p={p} novo={novo} />
                  </Link>
                ) : (
                  <div className={classe}>
                    <CardProduto p={p} novo={novo} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {paginas > 1 && <Paginacao pagina={pagina} paginas={paginas} href={(n) => href(categoria, n)} ativo={linkProduto} />}
    </section>
  );
}

function SecaoSobre({ loja, conteudo, fonte }: Base) {
  if (!conteudo.sobre_texto) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-8 rounded-xl bg-card p-6 sm:p-10">
        {loja.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={loja.logo_url} alt="" className="size-32 shrink-0 rounded-full object-cover" />
        ) : (
          <span className={`flex size-32 shrink-0 items-center justify-center rounded-full bg-muted text-5xl text-primary ${fonte}`}>
            {loja.nome.trim()[0]?.toUpperCase()}
          </span>
        )}
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
          <h2 className={`text-3xl not-italic sm:text-4xl ${fonte}`}>
            <TituloLoja texto={conteudo.sobre_titulo} />
          </h2>
          <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{conteudo.sobre_texto}</p>
        </div>
      </div>
    </section>
  );
}

function SecaoContato({ conteudo, fonte, whats }: Base) {
  if (!whats) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-primary p-7 text-white sm:p-10">
        <p className={`flex-[1_1_380px] text-2xl leading-tight not-italic sm:text-3xl ${fonte}`}>
          <TituloLoja texto={conteudo.contato_texto} classeDestaque="italic" />
        </p>
        <Button asChild className="h-14 bg-card px-7 text-base text-primary hover:bg-card/90"><a href={whats} target="_blank" rel="noopener">
          <IconeChat /> Chamar no WhatsApp
        </a></Button>
      </div>
    </section>
  );
}

/** Desenha as seções visíveis, na ordem escolhida pela loja. */
export function SecoesDaVitrine(
  props: Base & {
    produtos: Produto[];
    resumo: ItemResumo[];
    total?: number;
    pagina?: number;
    categoria: string | null;
    busca?: string;
    linkProduto?: boolean;
  },
) {
  const mapa: Record<SecaoId, React.ReactNode> = {
    destaque: <SecaoDestaque {...props} />,
    vantagens: <SecaoVantagens {...props} />,
    novidades: <SecaoNovidades
        {...props}
        total={props.total ?? props.produtos.length}
        pagina={props.pagina ?? 1}
        busca={props.busca ?? ""}
        linkProduto={props.linkProduto ?? true}
      />,
    sobre: <SecaoSobre {...props} />,
    contato: <SecaoContato {...props} />,
  };
  return (
    <div className="flex flex-col gap-5 sm:gap-8">
      {props.conteudo.secoes
        .filter((s) => s.visivel)
        .map((s) => (
          <div key={s.id}>{mapa[s.id]}</div>
        ))}
    </div>
  );
}

export function RedesSociais({ loja }: { loja: Pick<Loja, "instagram" | "tiktok"> }) {
  if (!loja.instagram && !loja.tiktok) return null;
  return (
    <span className="flex flex-wrap gap-4">
      {loja.instagram && (
        <a href={`https://instagram.com/${loja.instagram}`} target="_blank" rel="noopener" className="font-semibold text-primary">
          Instagram @{loja.instagram}
        </a>
      )}
      {loja.tiktok && (
        <a href={`https://tiktok.com/@${loja.tiktok}`} target="_blank" rel="noopener" className="font-semibold text-primary">
          TikTok @{loja.tiktok}
        </a>
      )}
    </span>
  );
}
