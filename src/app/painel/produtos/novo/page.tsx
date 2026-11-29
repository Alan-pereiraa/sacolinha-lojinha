import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { listOpenBags } from "@/lib/data/bags";
import { getProduct } from "@/lib/data/products";
import { SEGMENTS, storeCategories, storeSegment } from "@/lib/domain/segments";
import { hasSizes, isOneSize, sortBySize } from "@/lib/domain/sizes";
import { BarcodeIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { ProductForm, type ProductDraft } from "../product-form";

export const metadata: Metadata = { title: "Cadastrar produto" };

const stringParam = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function NewProductPage({ searchParams }: PageProps<"/painel/produtos/novo">) {
  const params = await searchParams;
  const { store } = await getMyStore();
  const openBags = await listOpenBags(store.id);
  const copyFromId = stringParam(params.copiar);
  const savedName = stringParam(params.salvo);
  let initialBagId = stringParam(params.sacola);

  let draft: ProductDraft | undefined;
  if (copyFromId) {
    const source = await getProduct(store.id, copyFromId);
    if (source) {
      const sized = hasSizes(source.variants);
      draft = {
        name: source.name,
        category: source.category,
        price: String(source.price).replace(".", ","),
        color: source.color ?? "",
        description: source.description ?? "",
        photos: source.photos,
        withSizes: sized,
        sizes: sized ? sortBySize(source.variants.filter((v) => !isOneSize(v.size))).map((v) => v.size) : undefined,
      };
      if (!initialBagId && source.bagId) initialBagId = source.bagId;
    }
  } else if (savedName) {
    draft = { category: stringParam(params.categoria), price: stringParam(params.preco), withSizes: params.tam === "1" };
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="heading text-4xl">{copyFromId ? "Duplicar produto" : "Cadastrar produto"}</h1>
        <Button asChild variant="outline" className="h-11">
          <Link href={`/painel/produtos/bipar${initialBagId ? `?sacola=${initialBagId}` : ""}`}>
            <BarcodeIcon size={18} /> Bipar vários de uma vez
          </Link>
        </Button>
      </header>
      {savedName && <Notice kind="success">“{savedName}” salvo! Já pode cadastrar o próximo.</Notice>}
      {copyFromId && <p className="text-sm text-muted-foreground">Mude o que for diferente (cor, tamanhos…) e bipe a etiqueta do novo produto.</p>}
      <ProductForm
        key={stringParam(params.n) ?? copyFromId ?? "new"}
        storeId={store.id}
        draft={draft}
        initialBarcode={stringParam(params.codigo)}
        openBags={openBags}
        initialBagId={initialBagId}
        categories={storeCategories(store)}
        segmentHasSizes={SEGMENTS[storeSegment(store)].hasSizes}
      />
    </>
  );
}
