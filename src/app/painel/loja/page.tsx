import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { getStorefrontPage } from "@/lib/data/storefront";
import { siteUrlFromEnv } from "@/lib/config";
import { BrandingForm } from "./branding-form";

export const metadata: Metadata = { title: "Minha loja" };

export default async function BrandingPage() {
  const { store } = await getMyStore();
  const { products } = await getStorefrontPage(store.id, null, "", 1);
  return (
    <>
      <header>
        <h1 className="heading text-4xl">Sua loja, seu jeito</h1>
        <p className="text-muted-foreground">Cores, textos, seções e redes sociais. Tudo que você muda aparece na prévia ao lado.</p>
      </header>
      <Link href="/painel/divulgar" className="panel flex items-center justify-between gap-3 lg:hidden">
        <span className="flex flex-col"><strong>Divulgar no WhatsApp</strong><span className="text-sm text-muted-foreground">Novidades para o grupo das clientes</span></span>
        <span className="font-bold text-primary">Abrir →</span>
      </Link>
      <BrandingForm store={store} products={products} siteUrl={siteUrlFromEnv() ?? ""} />
    </>
  );
}
