import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { bagLabel, listOpenBags } from "@/lib/data/bags";
import { storeCategories } from "@/lib/domain/segments";
import { Button } from "@/components/ui/button";
import { ScanBatch } from "./scan-batch";

export const metadata: Metadata = { title: "Bipar a sacola" };

export default async function ScanBatchPage({ searchParams }: PageProps<"/painel/produtos/bipar">) {
  const { sacola } = await searchParams;
  const bagId = typeof sacola === "string" ? sacola : undefined;
  const { store } = await getMyStore();
  const openBags = await listOpenBags(store.id);
  return (
    <>
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="heading text-4xl">Bipar a sacola inteira</h1>
          <Button asChild variant="outline" className="h-11">
            <Link href={`/painel/produtos/novo${bagId ? `?sacola=${bagId}` : ""}`}>Cadastrar um por um</Link>
          </Button>
        </div>
        <p className="max-w-2xl text-muted-foreground">
          Bipe todas as etiquetas, uma atrás da outra. Depois complete nome e preço numa lista e salve tudo de uma vez.
          Etiqueta repetida soma na quantidade; produto já cadastrado ganha estoque.
        </p>
      </header>
      <ScanBatch storeId={store.id} bags={openBags.map((bag) => ({ id: bag.id, label: bagLabel(bag) }))} initialBagId={bagId} categories={storeCategories(store)} />
    </>
  );
}
