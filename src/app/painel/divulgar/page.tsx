import type { Metadata } from "next";
import { getMyStore } from "@/lib/data/stores";
import { listBroadcastCandidates } from "@/lib/data/products";
import { siteUrlFromEnv } from "@/lib/config";
import { isEvolutionConfigured } from "@/lib/whatsapp/evolution";
import { BroadcastPanel } from "./broadcast-panel";

export const metadata: Metadata = { title: "Divulgar no WhatsApp" };

export default async function BroadcastPage() {
  const { store } = await getMyStore();
  const products = await listBroadcastCandidates(store.id);

  return (
    <>
      <header>
        <h1 className="heading text-4xl">Divulgar no WhatsApp</h1>
        <p className="text-muted-foreground">Mande as novidades para o grupo das suas clientes, com foto, tamanhos, preço e o link do produto.</p>
      </header>
      {!isEvolutionConfigured ? (
        <section className="panel flex flex-col gap-2">
          <h2 className="font-bold">Falta configurar o servidor do WhatsApp</h2>
          <p className="text-sm text-muted-foreground">
            Suba a Evolution API (veja o README, seção “WhatsApp”) e preencha <code>EVOLUTION_API_URL</code> e{" "}
            <code>EVOLUTION_API_KEY</code> no <code>.env.local</code>.
          </p>
        </section>
      ) : (
        <BroadcastPanel
          storeName={store.name}
          storeSlug={store.slug}
          siteUrl={siteUrlFromEnv() ?? ""}
          hasInstance={Boolean(store.whatsappInstance)}
          group={store.whatsappGroupId ? { id: store.whatsappGroupId, name: store.whatsappGroupName ?? "Grupo" } : null}
          products={products}
        />
      )}
    </>
  );
}
