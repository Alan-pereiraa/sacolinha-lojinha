import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicStore } from "@/lib/data/stores";
import { getPublicProduct } from "@/lib/data/storefront";
import { fontClassOf, photoShapeOf, storeStyle } from "@/lib/domain/themes";
import { isOneSize, sortBySize } from "@/lib/domain/sizes";
import { categoryLabel } from "@/lib/domain/segments";
import { formatBRL } from "@/lib/domain/format";
import { BackIcon } from "@/components/icons";
import { StoreFooter, StoreHeader } from "../../store-header";
import { Gallery, ProductOptions } from "./product-options";

export async function generateMetadata({ params }: PageProps<"/[slug]/p/[id]">): Promise<Metadata> {
  const { slug, id } = await params;
  const store = await getPublicStore(slug);
  const product = store ? await getPublicProduct(store.id, id) : null;
  if (!store || !product) return { title: "Produto não encontrado" };
  return {
    title: { absolute: `${product.name} · ${store.name}` },
    description: `${product.name} por ${formatBRL(product.price)}. Chame no WhatsApp.`,
    openGraph: { title: `${product.name} · ${formatBRL(product.price)}`, images: product.photos.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: PageProps<"/[slug]/p/[id]">) {
  const { slug, id } = await params;
  const store = await getPublicStore(slug);
  if (!store) notFound();
  const product = await getPublicProduct(store.id, id);
  if (!product) notFound();

  const fontClass = fontClassOf(store.font);
  const sizes = sortBySize(product.variants.filter((v) => !isOneSize(v.size))).map((v) => ({ size: v.size, available: v.stock > 0 }));
  const shape = photoShapeOf(store.photoShape);

  return (
    <div style={storeStyle(store)} className="min-h-screen bg-background text-foreground">
      <StoreHeader store={store}>
        <Link href={`/${store.slug}`} className="flex items-center gap-2 py-2.5 font-semibold text-primary">
          <BackIcon size={18} /> Voltar para a vitrine
        </Link>
      </StoreHeader>

      <main className="mx-auto flex max-w-[1240px] flex-wrap gap-12 px-6">
        <Gallery photos={product.photos} category={product.category} name={product.name} photoClassName={shape.photo} thumbClassName={shape.thumb} />

        <section className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 pt-2">
          <div className="flex flex-col gap-2">
            <span className="text-[13px] tracking-[0.08em] text-muted-foreground uppercase">{categoryLabel(product.category)}</span>
            <h1 className={`text-4xl leading-tight not-italic sm:text-5xl ${fontClass}`}>{product.name}</h1>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">{formatBRL(product.price)}</span>
              <span className="text-sm text-muted-foreground">Pix, cartão ou combinado</span>
            </div>
          </div>
          {product.color && <p className="text-sm"><strong>Cor:</strong> {product.color}</p>}
          <ProductOptions
            sizes={sizes}
            whatsapp={store.whatsapp}
            name={product.name}
            price={formatBRL(product.price)}
            path={`/${store.slug}/p/${product.id}`}
          />
          {product.description && <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{product.description}</p>}
        </section>
      </main>

      <StoreFooter store={store} />
    </div>
  );
}
