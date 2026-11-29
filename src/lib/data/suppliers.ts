import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { toCamel } from "@/lib/data/rows";
import type { Supplier } from "@/lib/types";

export const listSuppliers = cache(async (storeId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("suppliers")
    .select("id, name, commission_rate, default_term_days")
    .eq("store_id", storeId)
    .order("name");
  return toCamel<Supplier[]>(data ?? []).map((s) => ({ ...s, commissionRate: Number(s.commissionRate) }));
});

export async function createSupplier(storeId: string, supplier: Omit<Supplier, "id">) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("suppliers")
    .insert({ store_id: storeId, name: supplier.name, commission_rate: supplier.commissionRate, default_term_days: supplier.defaultTermDays })
    .select("id")
    .single();
  return { id: (data?.id as string | undefined) ?? null, error: error?.message ?? null };
}

export async function updateSupplier(storeId: string, supplier: Supplier) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("suppliers")
    .update({ name: supplier.name, commission_rate: supplier.commissionRate, default_term_days: supplier.defaultTermDays })
    .eq("id", supplier.id)
    .eq("store_id", storeId);
  return { error: error?.message ?? null };
}
