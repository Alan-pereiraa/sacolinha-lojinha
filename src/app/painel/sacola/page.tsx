import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { listOpenBags, listRecentClosedBags } from "@/lib/data/bags";
import { listSuppliers } from "@/lib/data/suppliers";
import { getProductsByIds, listBagStockSummaries } from "@/lib/data/products";
import { thumbnailUrl } from "@/lib/domain/photos";
import { daysUntil, formatBRL, shortDate, stripAccents } from "@/lib/domain/format";
import { isOneSize } from "@/lib/domain/sizes";
import { categoryLabel } from "@/lib/domain/segments";
import { ProductPhoto } from "@/components/product-photo";
import { BarcodeIcon, PlusIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { closeBagAction } from "./actions";
import { NewBagForm } from "./new-bag-form";
import { SuppliersList } from "./suppliers-list";

export const metadata: Metadata = { title: "Sacola" };

const PAGE_SIZE = 30;

const TABS = [
  { id: "disponiveis", label: "Disponíveis" },
  { id: "vendidas", label: "Vendidas" },
  { id: "todas", label: "Todas" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default async function BagPage({ searchParams }: PageProps<"/painel/sacola">) {
  const params = await searchParams;
  const tab: TabId = TABS.find((t) => t.id === params.aba)?.id ?? "disponiveis";
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const { store } = await getMyStore();
  const [openBags, suppliers] = await Promise.all([listOpenBags(store.id), listSuppliers(store.id)]);
  const bag = openBags.find((b) => b.id === params.sacola) ?? openBags[0];
  const busySupplierIds = new Set(openBags.map((b) => b.supplierId));
  const availableSuppliers = suppliers.filter((s) => !busySupplierIds.has(s.id));
  const query = (extra: Record<string, string>) => "?" + new URLSearchParams({ ...(bag ? { sacola: bag.id } : {}), ...extra }).toString();

  if (!bag || params.nova) {
    const closedBags = await listRecentClosedBags(store.id);
    return (
      <>
        <h1 className="heading text-4xl">Abrir uma sacola nova</h1>
        {openBags.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Já abertas: {openBags.map((b) => b.supplierName ?? b.name).join(", ")}. Cada empresa tem uma sacola aberta por vez.{" "}
            <Link href="/painel/sacola" className="font-bold text-primary">Voltar</Link>
          </p>
        )}
        <NewBagForm suppliers={availableSuppliers} />
        <SuppliersList suppliers={suppliers} />
        {closedBags.length > 0 && (
          <section className="panel flex flex-col gap-2">
            <h2 className="font-bold">Sacolas anteriores</h2>
            {closedBags.map((closed) => (
              <Link key={closed.id} href={`/painel/sacola/acerto/${closed.id}`} className="flex justify-between border-t border-border py-2.5 first:border-0">
                <span>{closed.name}</span>
                <span className="text-sm font-semibold text-primary">Ver acerto</span>
              </Link>
            ))}
          </section>
        )}
      </>
    );
  }

  const summaries = await listBagStockSummaries(store.id, bag.id);
  const itemCount = summaries.reduce((sum, p) => sum + p.stock + p.soldCount, 0);
  const soldCount = summaries.reduce((sum, p) => sum + p.soldCount, 0);
  const returnCount = summaries.reduce((sum, p) => sum + p.stock, 0);
  const soldValue = summaries.reduce((sum, p) => sum + p.soldCount * p.price, 0);
  const owedToSupplier = soldValue * (1 - bag.commissionRate / 100);

  const filteredIds = summaries
    .filter((p) => tab === "todas" || (tab === "disponiveis" ? p.stock > 0 : p.soldCount > 0))
    .filter((p) => !search || stripAccents(p.name).includes(stripAccents(search)))
    .map((p) => p.id);

  const pageCount = Math.max(1, Math.ceil(filteredIds.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Number.parseInt(typeof params.pagina === "string" ? params.pagina : "1", 10) || 1));
  const products = await getProductsByIds(store.id, filteredIds.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
  const daysLeft = daysUntil(bag.returnBy);
  const supplierName = bag.supplierName ?? "a empresa";

  return (
    <>
      <nav aria-label="Sacolas abertas" className="flex flex-wrap gap-2">
        {openBags.map((b) => (
          <Link
            key={b.id}
            href={`/painel/sacola?sacola=${b.id}`}
            aria-current={b.id === bag.id ? "page" : undefined}
            className={`flex flex-col rounded-md px-4 py-2.5 text-sm ${b.id === bag.id ? "bg-primary text-white" : "bg-card"}`}
          >
            <span className="font-bold">{b.supplierName ?? "Sacola"}</span>
            <span className={b.id === bag.id ? "opacity-85" : "text-muted-foreground"}>{b.name}</span>
          </Link>
        ))}
        <Link href="/painel/sacola?nova=1" className="flex items-center gap-1.5 rounded-md border-[1.5px] border-dashed border-primary px-4 py-2.5 text-sm font-bold text-primary">
          <PlusIcon size={16} />Sacola de outra empresa
        </Link>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {bag.supplierName && <p className="text-xs font-bold text-primary">{bag.supplierName}</p>}
          <h1 className="heading text-4xl">{bag.name}</h1>
          <p className="text-sm text-muted-foreground">
            Recebida {shortDate(bag.receivedOn)} · devolver até {shortDate(bag.returnBy)} ·{" "}
            {daysLeft >= 0 ? `faltam ${daysLeft} dias` : `atrasada ${-daysLeft} dias`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href={`/painel/produtos/bipar?sacola=${bag.id}`}><BarcodeIcon size={18} />Bipar vários</Link></Button>
          <Button asChild><Link href={`/painel/produtos/novo?sacola=${bag.id}`}><PlusIcon size={18} />Cadastrar produto</Link></Button>
        </div>
      </header>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
        <Stat label="Itens na sacola" value={String(itemCount)} />
        <Stat label="Vendidos" value={String(soldCount)} highlight />
        <Stat label="Para devolver" value={String(returnCount)} />
        <div className="flex flex-col gap-1 rounded-3xl bg-muted p-5">
          <span className="text-sm text-muted-foreground">A pagar para {supplierName}</span>
          <span className="text-2xl font-bold text-primary">{formatBRL(owedToSupplier)}</span>
        </div>
      </section>

      {params.salvo && <Notice kind="success">Produto salvo!</Notice>}

      <section className="panel flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Filtrar produtos" className="flex gap-1 rounded-full bg-background p-1">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={`/painel/sacola${query({ aba: t.id, ...(search ? { q: search } : {}) })}`}
                aria-current={t.id === tab ? "page" : undefined}
                className={`rounded-full px-4 py-2.5 text-sm font-bold ${t.id === tab ? "bg-primary text-white" : "text-foreground"}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <form className="flex">
            <input type="hidden" name="aba" value={tab} />
            <input type="hidden" name="sacola" value={bag.id} />
            <label htmlFor="q" className="sr-only">Buscar produto</label>
            <Input id="q" name="q" defaultValue={search} placeholder="Buscar por nome" className="h-11 w-56 rounded-full" />
          </form>
        </div>

        {products.length === 0 ? (
          <p className="rounded-md border-[1.5px] border-dashed border-border p-7 text-center text-muted-foreground">
            {summaries.length === 0 ? (
              <>Nenhum produto cadastrado ainda. <Link href={`/painel/produtos/bipar?sacola=${bag.id}`} className="font-bold underline">Bipar a sacola inteira</Link> ou <Link href={`/painel/produtos/novo?sacola=${bag.id}`} className="font-bold underline">cadastrar um por um</Link>.</>
            ) : (
              "Nenhum produto neste filtro."
            )}
          </p>
        ) : (
          <ul className="flex flex-col">
            {products.map((product) => {
              const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
              const sold = product.variants.reduce((sum, v) => sum + v.soldCount, 0);
              return (
                <li key={product.id} className="border-t border-border first:border-0">
                  <Link href={`/painel/produtos/${product.id}`} className="flex items-center gap-3.5 py-3 hover:bg-background/60">
                    <ProductPhoto photo={thumbnailUrl(product.photos[0])} category={product.category} alt="" className="h-16 w-13 shrink-0 rounded-sm" illustrationSize={36} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{product.name}</span>
                      <span className="truncate text-[13px] text-muted-foreground">
                        {categoryLabel(product.category)} · {product.variants.map((v) => (isOneSize(v.size) ? `${v.stock} em estoque` : `${v.size} (${v.stock})`)).join(" · ")}
                      </span>
                    </span>
                    <span className="hidden flex-col items-end text-sm sm:flex">
                      <span className="font-bold text-primary">{formatBRL(product.price)}</span>
                      <span className="text-muted-foreground">{stock} em estoque · {sold} vendidas</span>
                    </span>
                    {!product.visible && <span className="rounded-full bg-background px-2.5 py-1 text-[11px] font-bold text-muted-foreground">Oculta</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {pageCount > 1 && (
          <nav aria-label="Páginas" className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
            <span className="text-muted-foreground">
              {filteredIds.length} produtos · página {page} de {pageCount}
            </span>
            <span className="flex gap-2">
              {page > 1 && (
                <Button asChild variant="outline" className="h-10">
                  <Link href={`/painel/sacola${query({ aba: tab, ...(search ? { q: search } : {}), pagina: String(page - 1) })}`}>‹ Anterior</Link>
                </Button>
              )}
              {page < pageCount && (
                <Button asChild variant="outline" className="h-10">
                  <Link href={`/painel/sacola${query({ aba: tab, ...(search ? { q: search } : {}), pagina: String(page + 1) })}`}>Próxima ›</Link>
                </Button>
              )}
            </span>
          </nav>
        )}
      </section>

      <SuppliersList suppliers={suppliers} />

      <details className="panel">
        <summary className="cursor-pointer font-bold">Fechar sacola e gerar acerto</summary>
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Os {returnCount} itens restantes saem da vitrine e vão para a lista de devolução. Você paga {formatBRL(owedToSupplier)} para {supplierName}.
            As outras sacolas abertas continuam como estão.
          </p>
          <form action={closeBagAction.bind(null, bag.id)}>
            <Button>Sim, fechar {bag.name}</Button>
          </form>
        </div>
      </details>
    </>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex flex-col gap-1 rounded-3xl bg-card p-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-2xl font-bold ${highlight ? "text-primary" : ""}`}>{value}</span>
    </div>
  );
}
