import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toCamel } from "@/lib/data/rows";
import type { PaymentMethod, Sale } from "@/lib/types";

type SaleRow = Record<string, unknown> & { sale_items?: unknown[] };

function toSale(row: SaleRow): Sale {
  const { saleItems, ...sale } = toCamel<Omit<Sale, "items"> & { saleItems?: Sale["items"] }>(row);
  return { ...sale, total: Number(sale.total), commission: Number(sale.commission), items: saleItems ?? [] };
}

export async function listRecentSales(storeId: string, limit = 8) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sales")
    .select("id, total, commission, payment_method, installment_count, customer_name, customer_whatsapp, auto_reminders, paid, created_at, sale_items(product_name, size, quantity)")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as SaleRow[]).map(toSale);
}

export type FinalizeSaleInput = {
  items: { variantId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  installmentCount: number;
  customerName: string | null;
  customerWhatsapp: string | null;
  firstDueOn: string | null;
  dueByBagReturn: boolean;
  autoReminders: boolean;
};

export async function finalizeSale(input: FinalizeSaleInput) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finalize_sale", {
    p_items: input.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_payment_method: input.paymentMethod,
    p_installment_count: input.installmentCount,
    p_customer_name: input.customerName,
    p_customer_whatsapp: input.customerWhatsapp,
    p_first_due_on: input.firstDueOn,
    p_due_by_bag_return: input.dueByBagReturn,
    p_auto_reminders: input.autoReminders,
  });
  return { saleId: (data as string | null) ?? null, error: error?.message ?? null };
}

export async function setAutoReminders(storeId: string, saleId: string, enabled: boolean) {
  const supabase = await createClient();
  await supabase.from("sales").update({ auto_reminders: enabled }).eq("id", saleId).eq("store_id", storeId);
}
