import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { bagLabel, listOpenBags } from "@/lib/data/bags";
import { todayBrazil } from "@/lib/domain/installments";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "Vender" };

export default async function CheckoutPage() {
  const { store } = await getMyStore();
  const openBags = await listOpenBags(store.id);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="heading text-4xl">Bipou, vendeu</h1>
        <p className="text-muted-foreground">Aponte a câmera para o código de barras da etiqueta, ou use um leitor USB no campo de código.</p>
      </header>
      {openBags.length === 0 && (
        <p className="rounded-md bg-muted px-4 py-3 text-sm">
          Você não tem sacola aberta. As vendas ficam registradas, mas não entram no acerto.{" "}
          <Link href="/painel/sacola" className="font-bold text-primary">Abrir sacola</Link>
        </p>
      )}
      <Checkout openBags={openBags.map((bag) => ({ label: bagLabel(bag), returnBy: bag.returnBy }))} today={todayBrazil()} />
    </>
  );
}
