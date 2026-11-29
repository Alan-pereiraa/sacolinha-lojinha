import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMyStore } from "@/lib/data/stores";
import { listOpenBags } from "@/lib/data/bags";
import { getProduct } from "@/lib/data/products";
import { SEGMENTS, storeCategories, storeSegment } from "@/lib/domain/segments";
import { Button } from "@/components/ui/button";
import { deleteProductAction } from "../actions";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Editar produto" };

export default async function EditProductPage({ params }: PageProps<"/painel/produtos/[id]">) {
  const { id } = await params;
  const { store } = await getMyStore();
  const product = await getProduct(store.id, id);
  if (!product) notFound();
  const openBags = await listOpenBags(store.id);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="heading text-4xl">Editar {product.name}</h1>
        <Button asChild variant="outline" className="h-11">
          <Link href={`/painel/produtos/novo?copiar=${product.id}`}>Duplicar produto</Link>
        </Button>
      </header>
      <ProductForm
        storeId={store.id}
        product={product}
        openBags={openBags}
        categories={storeCategories(store)}
        segmentHasSizes={SEGMENTS[storeSegment(store)].hasSizes}
      />
      <details className="panel">
        <summary className="cursor-pointer font-bold">Excluir produto</summary>
        <form action={deleteProductAction.bind(null, product.id)} className="mt-3 flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Se o produto já teve vendas, ele só é escondido para manter o histórico.</p>
          <Button>Sim, excluir</Button>
        </form>
      </details>
    </>
  );
}
