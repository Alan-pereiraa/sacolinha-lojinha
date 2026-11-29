import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/data/rows";
import type { Bag, BagStatus } from "@/lib/types";

type BagRow = {
  id: string;
  store_id: string;
  supplier_id: string | null;
  name: string;
  received_on: string;
  return_by: string;
  commission_rate: number | string;
  status: BagStatus;
  closed_at: string | null;
  suppliers?: { name: string } | { name: string }[] | null;
};

const BAG_COLUMNS = "id, store_id, supplier_id, name, received_on, return_by, commission_rate, status, closed_at, suppliers(name)";

function toBag(row: BagRow): Bag {
  return {
    id: row.id,
    storeId: row.store_id,
    supplierId: row.supplier_id,
    name: row.name,
    receivedOn: row.received_on,
    returnBy: row.return_by,
    commissionRate: Number(row.commission_rate),
    status: row.status,
    closedAt: row.closed_at,
    supplierName: one(row.suppliers)?.name ?? null,
  };
}

export function bagLabel(bag: Pick<Bag, "name" | "supplierName">) {
  return bag.supplierName ? `${bag.name} · ${bag.supplierName}` : bag.name;
}

export const listOpenBags = cache(async (storeId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bags")
    .select(BAG_COLUMNS)
    .eq("store_id", storeId)
    .eq("status", "open")
    .order("return_by", { ascending: true });
  return ((data ?? []) as BagRow[]).map(toBag);
});

export async function listRecentClosedBags(storeId: string, limit = 5) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bags")
    .select(BAG_COLUMNS)
    .eq("store_id", storeId)
    .eq("status", "closed")
    .order("closed_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as BagRow[]).map(toBag);
}

export async function getBag(storeId: string, bagId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("bags").select(BAG_COLUMNS).eq("id", bagId).eq("store_id", storeId).maybeSingle();
  return data ? toBag(data as BagRow) : null;
}

export async function openBag(storeId: string, bag: { supplierId: string; name: string; receivedOn: string; returnBy: string; commissionRate: number }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bags")
    .insert({
      store_id: storeId,
      supplier_id: bag.supplierId,
      name: bag.name,
      received_on: bag.receivedOn,
      return_by: bag.returnBy,
      commission_rate: bag.commissionRate,
    })
    .select("id")
    .single();
  return { id: (data?.id as string | undefined) ?? null, error: error?.message ?? null };
}

export async function closeBag(storeId: string, bagId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bags")
    .update({ status: "closed", closed_at: new Date().toISOString() })
    .eq("id", bagId)
    .eq("store_id", storeId);
  if (error) return { error: error.message };
  const { data: products } = await supabase.from("products").select("id").eq("bag_id", bagId).eq("store_id", storeId);
  const ids = ((products ?? []) as { id: string }[]).map((p) => p.id);
  if (ids.length) await supabase.from("products").update({ visible: false }).in("id", ids);
  return { error: null };
}
