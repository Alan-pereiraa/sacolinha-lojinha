import Link from "next/link";
import type { StorefrontContent } from "@/lib/domain/storefront-content";
import type { Product, SectionId, Store } from "@/lib/types";
import { categoryLabel, storeCategories } from "@/lib/domain/segments";
import { formatBRL } from "@/lib/domain/format";
import { STOREFRONT_PAGE_SIZE } from "@/lib/cache-tags";
import { thumbnailUrl } from "@/lib/domain/photos";
import { isOneSize, sortBySize } from "@/lib/domain/sizes";
import { ProductPhoto } from "@/components/product-photo";
import { BoxIcon, ChatIcon, InstagramIcon, PinIcon, SearchIcon } from "@/components/icons";
import { StoreTitle } from "@/components/store-title";
import { Button } from "@/components/ui/button";

type SectionProps = { store: Store; content: StorefrontContent; fontClass: string; photoShape: string; whatsappUrl: string | null };

const PRODUCTS_ANCHOR = "novidades";
const NEW_PRODUCT_WINDOW_MS = 7 * 86_400_000;

export function AnnouncementBar({ text }: { text: string }) {
  if (!text) return null;
  return <div className="bg-primary px-4 py-2.5 text-center text-[13px] font-medium text-white">{text}</div>;
}

function StoreInitial({ store, className }: { store: Store; className: string }) {
  return store.logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={store.logoUrl} alt="" className={`${className} rounded-full object-cover`} />
  ) : null;
}

export function StoreProfile({
  store,
  content,
  fontClass,
  whatsappUrl,
  productCount,
}: {
  store: Store;
  content: StorefrontContent;
  fontClass: string;
  whatsappUrl: string | null;
  productCount: number;
}) {
  const bio = content.aboutText || content.heroText;
  return (
    <section aria-label={store.name} className="mx-auto max-w-[1240px] sm:px-6">
      <div className="relative h-44 overflow-hidden bg-primary sm:h-72 sm:rounded-b-xl lg:h-80">
        {store.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={store.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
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
          {store.logoUrl ? (
            <StoreInitial store={store} className="size-28 sm:size-40" />
          ) : (
            <span className={`flex size-28 items-center justify-center rounded-full bg-muted text-5xl text-primary sm:size-40 sm:text-6xl ${fontClass}`}>
              {store.name.trim()[0]?.toUpperCase()}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center sm:items-start sm:pb-2 sm:text-left">
          <h1 className={`text-3xl leading-tight not-italic sm:text-[40px] ${fontClass}`}>{store.name}</h1>
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground sm:justify-start">
            {store.city && (
              <span className="inline-flex items-center gap-1">
                <PinIcon size={16} />
                {store.city}
              </span>
            )}
            <span>
              <strong className="text-foreground">{productCount}</strong> {productCount === 1 ? "produto" : "produtos"}
            </span>
          </p>
          {bio && <p className="line-clamp-2 max-w-xl text-[15px] text-muted-foreground">{bio}</p>}
        </div>

        <div className="flex w-full gap-2.5 sm:w-auto sm:pb-2">
          {whatsappUrl && (
            <Button asChild className="flex-1 sm:flex-none">
              <a href={whatsappUrl} target="_blank" rel="noopener">
                <ChatIcon size={18} /> WhatsApp
              </a>
            </Button>
          )}
          {store.instagram && (
            <Button asChild variant="outline" className="flex-1 sm:flex-none">
              <a href={`https://instagram.com/${store.instagram}`} target="_blank" rel="noopener" aria-label={`Instagram @${store.instagram}`}>
                <InstagramIcon size={18} /> <span className="sm:hidden lg:inline">Instagram</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroSection({ store, content, fontClass }: SectionProps) {
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-xl bg-muted px-6 py-6 sm:px-10 sm:py-8">
        <div className="relative flex min-w-0 flex-[1_1_320px] flex-col gap-2">
          {content.heroLabel && <span className="text-xs font-bold tracking-[0.16em] text-primary uppercase">{content.heroLabel}</span>}
          <h2 className={`text-2xl leading-tight not-italic sm:text-3xl ${fontClass}`}>
            <StoreTitle text={content.heroTitle} />
          </h2>
        </div>
        <Button asChild className="relative">
          <a href={`/${store.slug}#${PRODUCTS_ANCHOR}`}>{content.heroButton}</a>
        </Button>
      </div>
    </section>
  );
}

function PerksSection({ content }: SectionProps) {
  if (content.perks.length === 0) return null;
  return (
    <section aria-label="Vantagens" className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:gap-3">
        {content.perks.map((perk) => (
          <li key={perk.title} className="flex items-center gap-3 rounded-xl bg-card px-3.5 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
              <BoxIcon size={18} />
            </span>
            <span className="flex min-w-0 flex-col">
              <strong className="text-[13px] leading-tight sm:text-sm">{perk.title}</strong>
              {perk.text && <span className="hidden text-xs text-muted-foreground sm:block">{perk.text}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductCard({ product, isNew }: { product: Product; isNew: boolean }) {
  const available = sortBySize(product.variants.filter((v) => v.stock > 0));
  const stock = available.reduce((sum, v) => sum + v.stock, 0);
  const sizes = available.filter((v) => !isOneSize(v.size)).map((v) => v.size);
  return (
    <>
      <div className="relative">
        <ProductPhoto photo={thumbnailUrl(product.photos[0])} category={product.category} alt={product.name} className="aspect-square w-full" background="bg-muted" illustrationSize={72} />
        {isNew && <span className="absolute top-2 left-2 rounded-sm bg-primary px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">Novo</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <span className="line-clamp-2 min-h-[2.5em] text-[13px] leading-[1.25] sm:text-sm">{product.name}</span>
        <span className="text-lg leading-tight font-bold text-foreground sm:text-xl">{formatBRL(product.price)}</span>
        <span className="mt-auto flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground sm:text-xs">
          {sizes.length > 0 && <span className="truncate">Tam. {sizes.join(" · ")}</span>}
          {stock === 1 && <span className="font-semibold text-primary">Última unidade</span>}
        </span>
      </div>
    </>
  );
}

type SummaryItem = { id: string; category: string; createdAt?: string | null };

function PageLink({ url, children, label }: { url: string | null; children: React.ReactNode; label?: string }) {
  const className = "flex h-10 min-w-10 items-center justify-center rounded-lg bg-card px-3 text-sm font-semibold";
  return url ? (
    <Link href={url} aria-label={label} className={`${className} hover:bg-muted`}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

function Pagination({ page, pageCount, href, interactive }: { page: number; pageCount: number; href: (n: number) => string; interactive: boolean }) {
  const numbers = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pageCount])]
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);
  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-1.5 pt-3">
      {page > 1 && (
        <PageLink url={interactive ? href(page - 1) : null} label="Página anterior">
          ‹ Anterior
        </PageLink>
      )}
      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          {n === page ? (
            <span aria-current="page" className="flex h-10 min-w-10 items-center justify-center rounded-lg bg-primary px-3 text-sm font-bold text-white">
              {n}
            </span>
          ) : (
            <PageLink url={interactive ? href(n) : null} label={`Página ${n}`}>
              {n}
            </PageLink>
          )}
        </span>
      ))}
      {page < pageCount && (
        <PageLink url={interactive ? href(page + 1) : null} label="Próxima página">
          Próxima ›
        </PageLink>
      )}
    </nav>
  );
}

type ProductsSectionProps = SectionProps & {
  products: Product[];
  summary: SummaryItem[];
  total: number;
  page: number;
  category: string | null;
  search: string;
  interactive: boolean;
};

function ProductsSection({ store, content, fontClass, products, summary, total, page, category, search, interactive }: ProductsSectionProps) {
  const order = storeCategories(store);
  const position = (c: string) => (order.indexOf(c) >= 0 ? order.indexOf(c) : order.length);
  const categoriesWithProducts = [...new Set(summary.map((p) => p.category))]
    .sort((a, b) => position(a) - position(b) || categoryLabel(a).localeCompare(categoryLabel(b), "pt-BR"))
    .map((c) => ({ id: c as string | null, label: categoryLabel(c) }));
  const pageCount = Math.max(1, Math.ceil(total / STOREFRONT_PAGE_SIZE));
  const newSince = Date.parse(summary[0]?.createdAt ?? "") - NEW_PRODUCT_WINDOW_MS;
  const isNew = (p: { createdAt?: string | null }) => Date.parse(p.createdAt ?? "") >= newSince;
  const highlightNew = summary.some((p) => !isNew(p));
  const href = (cat: string | null, targetPage = 1, keepSearch = true) => {
    const query = new URLSearchParams({
      ...(cat ? { cat } : {}),
      ...(search && keepSearch ? { q: search } : {}),
      ...(targetPage > 1 ? { pagina: String(targetPage) } : {}),
    }).toString();
    return `/${store.slug}${query ? `?${query}` : ""}#${PRODUCTS_ANCHOR}`;
  };
  return (
    <section id={PRODUCTS_ANCHOR} className="mx-auto flex max-w-[1240px] scroll-mt-4 flex-col gap-3 px-3 sm:gap-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className={`text-2xl not-italic sm:text-3xl ${fontClass}`}>
          <StoreTitle text={content.newArrivalsTitle} />
        </h2>
        {interactive ? (
          <form action={`/${store.slug}#${PRODUCTS_ANCHOR}`} role="search" className="relative w-full sm:w-80">
            {category && <input type="hidden" name="cat" value={category} />}
            <label htmlFor="storefront-search" className="sr-only">
              Buscar nesta loja
            </label>
            <input
              id="storefront-search"
              name="q"
              defaultValue={search}
              placeholder="Buscar nesta loja"
              className="h-11 w-full rounded-lg border border-border bg-card pr-12 pl-4 text-[15px] outline-none focus:border-primary"
            />
            <button aria-label="Buscar" className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-lg bg-primary text-white">
              <SearchIcon size={18} />
            </button>
          </form>
        ) : (
          <div className="flex h-11 w-full items-center rounded-lg border border-border bg-card pl-4 text-[15px] text-muted-foreground sm:w-80">Buscar nesta loja</div>
        )}
      </div>

      {categoriesWithProducts.length > 1 && (
        <nav aria-label="Categorias" className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: null as string | null, label: "Todos" }, ...categoriesWithProducts].map((c) => {
            const active = c.id === category;
            return (
              <Link
                key={c.label}
                href={href(c.id)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 shrink-0 items-center rounded-lg border px-4 text-sm font-semibold ${active ? "border-primary bg-primary text-white" : "border-border bg-card"}`}
              >
                {c.label}
              </Link>
            );
          })}
        </nav>
      )}

      <p className="px-1 text-sm text-muted-foreground">
        {search ? (
          <>
            Resultados para <strong className="text-foreground">“{search}”</strong>:{" "}
          </>
        ) : null}
        {total} {total === 1 ? "produto" : "produtos"}
        {pageCount > 1 && <> · página {page} de {pageCount}</>}
        {search && (
          <>
            {" "}
            ·{" "}
            <Link href={href(category, 1, false)} scroll={false} className="font-semibold text-primary">
              limpar busca
            </Link>
          </>
        )}
      </p>

      {products.length === 0 ? (
        <p className="rounded-xl border-[1.5px] border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          {search
            ? "Nada encontrado com esse nome. Tente outra palavra ou me chama no WhatsApp."
            : "Os produtos novos chegam em breve. Me chama no WhatsApp para saber antes!"}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5">
          {products.map((product) => {
            const markNew = highlightNew && isNew(product);
            const cardClassName =
              "flex h-full flex-col overflow-hidden rounded-xl bg-card shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.10)]";
            return (
              <li key={product.id}>
                {interactive ? (
                  <Link href={`/${store.slug}/p/${product.id}`} className={cardClassName}>
                    <ProductCard product={product} isNew={markNew} />
                  </Link>
                ) : (
                  <div className={cardClassName}>
                    <ProductCard product={product} isNew={markNew} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} href={(n) => href(category, n)} interactive={interactive} />}
    </section>
  );
}

function AboutSection({ store, content, fontClass }: SectionProps) {
  if (!content.aboutText) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-8 rounded-xl bg-card p-6 sm:p-10">
        {store.logoUrl ? (
          <StoreInitial store={store} className="size-32 shrink-0" />
        ) : (
          <span className={`flex size-32 shrink-0 items-center justify-center rounded-full bg-muted text-5xl text-primary ${fontClass}`}>
            {store.name.trim()[0]?.toUpperCase()}
          </span>
        )}
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
          <h2 className={`text-3xl not-italic sm:text-4xl ${fontClass}`}>
            <StoreTitle text={content.aboutTitle} />
          </h2>
          <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{content.aboutText}</p>
        </div>
      </div>
    </section>
  );
}

function ContactSection({ content, fontClass, whatsappUrl }: SectionProps) {
  if (!whatsappUrl) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-primary p-7 text-white sm:p-10">
        <p className={`flex-[1_1_380px] text-2xl leading-tight not-italic sm:text-3xl ${fontClass}`}>
          <StoreTitle text={content.contactText} highlightClassName="italic" />
        </p>
        <Button asChild className="h-14 bg-card px-7 text-base text-primary hover:bg-card/90">
          <a href={whatsappUrl} target="_blank" rel="noopener">
            <ChatIcon /> Chamar no WhatsApp
          </a>
        </Button>
      </div>
    </section>
  );
}

export function StorefrontSections(
  props: SectionProps & {
    products: Product[];
    summary: SummaryItem[];
    total?: number;
    page?: number;
    category: string | null;
    search?: string;
    interactive?: boolean;
  },
) {
  const sections: Record<SectionId, React.ReactNode> = {
    hero: <HeroSection {...props} />,
    perks: <PerksSection {...props} />,
    new_arrivals: (
      <ProductsSection
        {...props}
        total={props.total ?? props.products.length}
        page={props.page ?? 1}
        search={props.search ?? ""}
        interactive={props.interactive ?? true}
      />
    ),
    about: <AboutSection {...props} />,
    contact: <ContactSection {...props} />,
  };
  return (
    <div className="flex flex-col gap-5 sm:gap-8">
      {props.content.sections
        .filter((s) => s.visible)
        .map((s) => (
          <div key={s.id}>{sections[s.id]}</div>
        ))}
    </div>
  );
}

export function SocialLinks({ store }: { store: Pick<Store, "instagram" | "tiktok"> }) {
  if (!store.instagram && !store.tiktok) return null;
  return (
    <span className="flex flex-wrap gap-4">
      {store.instagram && (
        <a href={`https://instagram.com/${store.instagram}`} target="_blank" rel="noopener" className="font-semibold text-primary">
          Instagram @{store.instagram}
        </a>
      )}
      {store.tiktok && (
        <a href={`https://tiktok.com/@${store.tiktok}`} target="_blank" rel="noopener" className="font-semibold text-primary">
          TikTok @{store.tiktok}
        </a>
      )}
    </span>
  );
}
