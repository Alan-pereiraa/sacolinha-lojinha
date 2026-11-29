import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMyStore } from "@/lib/data/stores";
import { getBag } from "@/lib/data/bags";
import { listBagProducts } from "@/lib/data/products";
import { formatBRL, shortDate } from "@/lib/domain/format";
import { isOneSize } from "@/lib/domain/sizes";
import { settlement } from "@/lib/domain/bags";
import { Button } from "@/components/ui/button";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Acerto da sacola" };

const sizeLabel = (size: string) => (isOneSize(size) ? "—" : size);

export default async function SettlementPage({ params }: PageProps<"/painel/sacola/acerto/[id]">) {
  const { id } = await params;
  const { store } = await getMyStore();
  const bag = await getBag(store.id, id);
  if (!bag) notFound();
  const products = await listBagProducts(store.id, id);
  const supplierName = bag.supplierName ?? "a empresa";

  const lines = products.flatMap((p) => p.variants.map((v) => ({ productName: p.name, price: p.price, size: v.size, barcode: v.barcode, stock: v.stock, soldCount: v.soldCount })));
  const result = settlement(lines, bag.commissionRate);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading text-4xl">Acerto · {bag.name}</h1>
          <p className="text-sm text-muted-foreground">
            {store.name} · {supplierName} · recebida {shortDate(bag.receivedOn)}
            {bag.status === "closed" ? " · fechada" : " · ainda aberta"}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <PrintButton />
          {bag.status === "closed" && <Button asChild><Link href="/painel/sacola?nova=1">Abrir próxima sacola</Link></Button>}
        </div>
      </header>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <div className="panel"><p className="text-sm text-muted-foreground">Total vendido</p><p className="text-2xl font-bold">{formatBRL(result.soldValue)}</p></div>
        <div className="panel"><p className="text-sm text-muted-foreground">Seu lucro ({bag.commissionRate}%)</p><p className="text-2xl font-bold">{formatBRL(result.commission)}</p></div>
        <div className="rounded-md bg-primary p-6 text-white"><p className="text-sm opacity-85">Pagar para {supplierName}</p><p className="text-2xl font-bold">{formatBRL(result.owedToSupplier)}</p></div>
      </section>

      <SettlementTable
        title={`Devolver (${result.returnCount} itens)`}
        headers={["Produto", "Tam.", "Código", "Qtd."]}
        rows={result.toReturn.map((l) => [l.productName, sizeLabel(l.size), l.barcode ?? "—", String(l.stock)])}
      />
      <SettlementTable
        title={`Vendidas (${result.soldCount} itens)`}
        headers={["Produto", "Tam.", "Qtd.", "Valor"]}
        rows={result.sold.map((l) => [l.productName, sizeLabel(l.size), String(l.soldCount), formatBRL(l.soldCount * l.price)])}
      />
    </>
  );
}

function SettlementTable({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <section className="panel flex flex-col gap-3">
      <h2 className="heading text-2xl">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="text-left text-xs tracking-wider text-muted-foreground uppercase">
              {headers.map((h) => <th key={h} className="py-2 pr-3 font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={headers.length} className="py-3 text-muted-foreground">Nada aqui.</td></tr>}
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-border">
                {row.map((cell, j) => <td key={j} className="py-2.5 pr-3">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
