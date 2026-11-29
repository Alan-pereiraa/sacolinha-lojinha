import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicStore } from "@/lib/data/stores";
import { getStorefrontPage, getStorefrontSummary } from "@/lib/data/storefront";
import { fontClassOf, photoShapeOf, storeStyle } from "@/lib/domain/themes";
import { storefrontContent } from "@/lib/domain/storefront-content";
import { whatsappLink } from "@/lib/domain/format";
import { AnnouncementBar, StoreProfile, StorefrontSections } from "@/components/storefront/sections";
import { StoreFooter } from "./store-header";

const MAX_PAGE = 500;
const MAX_SEARCH_LENGTH = 60;
const MAX_CATEGORY_LENGTH = 40;

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStore(slug);
  if (!store) return { title: "Loja não encontrada" };
  return {
    title: { absolute: store.name },
    description: `Veja as novidades da ${store.name} e chame no WhatsApp.`,
    openGraph: { title: store.name, images: store.coverUrl ? [store.coverUrl] : store.logoUrl ? [store.logoUrl] : [] },
  };
}

export default async function StorefrontPage({ params, searchParams }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const { cat, q, pagina } = await searchParams;
  const store = await getPublicStore(slug);
  if (!store) notFound();

  const category = typeof cat === "string" && cat.trim() && cat.length <= MAX_CATEGORY_LENGTH ? cat.trim() : null;
  const search = typeof q === "string" ? q.trim().slice(0, MAX_SEARCH_LENGTH) : "";
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(typeof pagina === "string" ? pagina : "1", 10) || 1));
  const [summary, { products, total }] = await Promise.all([
    getStorefrontSummary(store.id),
    getStorefrontPage(store.id, category, search, page),
  ]);
  const fontClass = fontClassOf(store.font);
  const content = storefrontContent(store);
  const whatsappUrl = whatsappLink(store.whatsapp, `Oi! Vi a vitrine da ${store.name} e queria saber mais.`);

  return (
    <div style={storeStyle(store)} className="min-h-screen bg-background text-foreground">
      <AnnouncementBar text={content.announcement} />

      <StoreProfile store={store} content={content} fontClass={fontClass} whatsappUrl={whatsappUrl} productCount={summary.length} />

      <div className="h-5 sm:h-6" />
      <StorefrontSections
        store={store}
        content={content}
        fontClass={fontClass}
        photoShape={photoShapeOf(store.photoShape).photo}
        whatsappUrl={whatsappUrl}
        products={products}
        summary={summary}
        total={total}
        page={page}
        category={category}
        search={search}
      />

      <StoreFooter store={store} />
    </div>
  );
}
