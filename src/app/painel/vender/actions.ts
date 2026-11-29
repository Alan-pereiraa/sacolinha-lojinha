"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { productsTag } from "@/lib/cache-tags";
import { findVariantByBarcode } from "@/lib/data/products";
import { finalizeSale } from "@/lib/data/sales";
import { getMyStore } from "@/lib/data/stores";
import { todayBrazil } from "@/lib/domain/installments";
import { friendlyError } from "@/lib/errors";

const MAX_QUANTITY_PER_ITEM = 50;
const MAX_INSTALLMENT_COUNT = 12;

const saleSchema = z.object({
  items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM) })).min(1),
  paymentMethod: z.enum(["pix", "card", "cash", "tab"]),
  installmentCount: z.number().int().min(1).max(MAX_INSTALLMENT_COUNT),
  customerName: z.string().max(80).optional(),
  customerWhatsapp: z.string().max(30).optional(),
  dueMode: z.enum(["date", "bag"]).default("date"),
  firstDueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  autoReminders: z.boolean().default(true),
});

export async function finalizeSaleAction(input: z.input<typeof saleSchema>) {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return { error: "Confira os produtos e o pagamento." };
  const { store } = await getMyStore();
  const sale = parsed.data;
  const isTab = sale.paymentMethod === "tab";
  if (isTab) {
    if (!sale.customerName?.trim()) return { error: "No caderninho, informe o nome de quem vai pagar." };
    if (sale.dueMode === "date" && sale.firstDueOn && sale.firstDueOn < todayBrazil()) return { error: "A data do primeiro vencimento já passou." };
  }

  const { saleId, error } = await finalizeSale({
    items: sale.items,
    paymentMethod: sale.paymentMethod,
    installmentCount: isTab ? sale.installmentCount : 1,
    customerName: sale.customerName?.trim() || null,
    customerWhatsapp: isTab ? sale.customerWhatsapp?.trim() || null : null,
    firstDueOn: isTab && sale.dueMode === "date" ? sale.firstDueOn ?? null : null,
    dueByBagReturn: isTab && sale.dueMode === "bag",
    autoReminders: sale.autoReminders,
  });
  if (error) return { error: friendlyError(error) };
  updateTag(productsTag(store.id));
  revalidatePath("/painel", "layout");
  return { ok: true as const, saleId };
}

export async function findByBarcodeAction(barcode: string) {
  const trimmed = barcode.trim();
  if (!trimmed) return null;
  const { store } = await getMyStore();
  return findVariantByBarcode(store.id, trimmed);
}
