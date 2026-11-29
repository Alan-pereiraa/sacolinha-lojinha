import "server-only";
import { createClient } from "@/lib/supabase/server";
import { one, toCamel } from "@/lib/data/rows";
import { ONE_SIZE, isOneSize } from "@/lib/domain/sizes";
import type { BagStatus, Product } from "@/lib/types";

const PRODUCT_WITH_VARIANTS = "*, variants(*)";

function toProduct(row: unknown): Product {
  const product = toCamel<Product>(row);
  return { ...product, price: Number(product.price), variants: product.variants ?? [] };
}

export async function getProduct(storeId: string, productId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_WITH_VARIANTS).eq("id", productId).eq("store_id", storeId).maybeSingle();
  return data ? toProduct(data) : null;
}

export async function getProductsByIds(storeId: string, ids: string[]) {
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_WITH_VARIANTS).eq("store_id", storeId).in("id", ids);
  const byId = new Map(((data ?? []) as { id: string }[]).map((row) => [row.id, toProduct(row)]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
}

export async function listBagProducts(storeId: string, bagId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_WITH_VARIANTS).eq("store_id", storeId).eq("bag_id", bagId).order("name");
  return ((data ?? []) as unknown[]).map(toProduct);
}

export type ProductStockSummary = { id: string; name: string; price: number; createdAt: string; stock: number; soldCount: number };

export async function listBagStockSummaries(storeId: string, bagId: string): Promise<ProductStockSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, price, created_at, variants(stock, sold_count)")
    .eq("store_id", storeId)
    .eq("bag_id", bagId)
    .order("created_at", { ascending: false });
  type Row = { id: string; name: string; price: number; created_at: string; variants: { stock: number; sold_count: number }[] };
  return ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    name: row.name,
    price: Number(row.price),
    createdAt: row.created_at,
    stock: row.variants.reduce((sum, v) => sum + v.stock, 0),
    soldCount: row.variants.reduce((sum, v) => sum + v.sold_count, 0),
  }));
}

export type OpenBagVariantStat = { stock: number; soldCount: number; productName: string; price: number; bagId: string };

export async function listOpenBagVariantStats(storeId: string): Promise<OpenBagVariantStat[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("variants")
    .select("stock, sold_count, products!inner(name, price, bag_id, bags!inner(status))")
    .eq("store_id", storeId)
    .eq("products.bags.status", "open");
  type ProductRow = { name: string; price: number; bag_id: string };
  type Row = { stock: number; sold_count: number; products: ProductRow | ProductRow[] };
  return ((data ?? []) as Row[]).flatMap((row) => {
    const product = one(row.products);
    return product ? [{ stock: row.stock, soldCount: row.sold_count, productName: product.name, price: Number(product.price), bagId: product.bag_id }] : [];
  });
}

export async function listBroadcastCandidates(storeId: string, limit = 60) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, price, photos, category, broadcast_at, created_at, variants(id, size, stock)")
    .eq("store_id", storeId)
    .eq("visible", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as unknown[]).map(toProduct).filter((p) => p.variants.some((v) => v.stock > 0));
}

export async function markBroadcast(productId: string) {
  const supabase = await createClient();
  await supabase.from("products").update({ broadcast_at: new Date().toISOString() }).eq("id", productId);
}

export type ProductInput = {
  name: string;
  category: string;
  price: number;
  color: string | null;
  description: string | null;
  visible: boolean;
  photos: string[];
};

export type VariantInput = { id?: string; size: string; barcode: string | null; stock: number };

const storedSize = (size: string) => (isOneSize(size) ? ONE_SIZE : size);

export async function saveProduct(storeId: string, params: { productId?: string; bagId: string | null; product: ProductInput; variants: VariantInput[] }) {
  const supabase = await createClient();
  const fields = {
    name: params.product.name,
    category: params.product.category,
    price: params.product.price,
    color: params.product.color,
    description: params.product.description,
    visible: params.product.visible,
    photos: params.product.photos,
  };

  let productId = params.productId;
  if (productId) {
    const { error } = await supabase
      .from("products")
      .update({ ...fields, ...(params.bagId ? { bag_id: params.bagId } : {}) })
      .eq("id", productId)
      .eq("store_id", storeId);
    if (error) return { productId: null, bagId: null, error: error.message };
  } else {
    const { data, error } = await supabase.from("products").insert({ ...fields, store_id: storeId, bag_id: params.bagId }).select("id").single();
    if (error) return { productId: null, bagId: null, error: error.message };
    productId = data.id as string;
  }

  const { data: current } = await supabase.from("variants").select("id, sold_count").eq("product_id", productId);
  const kept = new Set(params.variants.map((v) => v.id).filter(Boolean));
  for (const existing of (current ?? []) as { id: string; sold_count: number }[]) {
    if (kept.has(existing.id)) continue;
    if (existing.sold_count > 0) await supabase.from("variants").update({ stock: 0 }).eq("id", existing.id);
    else await supabase.from("variants").delete().eq("id", existing.id);
  }
  for (const variant of params.variants) {
    const row = { size: storedSize(variant.size), barcode: variant.barcode, stock: variant.stock };
    const { error } = variant.id
      ? await supabase.from("variants").update(row).eq("id", variant.id).eq("store_id", storeId)
      : await supabase.from("variants").insert({ ...row, product_id: productId, store_id: storeId });
    if (error) return { productId, bagId: null, error: error.message };
  }

  const { data: saved } = await supabase.from("products").select("bag_id").eq("id", productId).maybeSingle();
  return { productId, bagId: (saved?.bag_id as string | null | undefined) ?? null, error: null };
}

export async function deleteProduct(storeId: string, productId: string) {
  const supabase = await createClient();
  const { data: sold } = await supabase.from("variants").select("sold_count").eq("product_id", productId).gt("sold_count", 0).limit(1);
  if (sold && sold.length) {
    await supabase.from("products").update({ visible: false }).eq("id", productId).eq("store_id", storeId);
    await supabase.from("variants").update({ stock: 0 }).eq("product_id", productId).eq("store_id", storeId);
  } else {
    await supabase.from("products").delete().eq("id", productId).eq("store_id", storeId);
  }
}

export type BatchProduct = { name: string; category: string; price: number; variants: { size: string; barcode: string; stock: number }[] };

export async function createProductsBatch(storeId: string, bagId: string | null, visible: boolean, products: BatchProduct[]) {
  const supabase = await createClient();
  const productRows = products.map((p) => ({
    id: crypto.randomUUID(),
    store_id: storeId,
    bag_id: bagId,
    name: p.name,
    category: p.category,
    price: p.price,
    visible,
    photos: [],
  }));
  const variantRows = products.flatMap((p, i) =>
    p.variants.map((v) => ({ product_id: productRows[i].id, store_id: storeId, size: storedSize(v.size), barcode: v.barcode, stock: v.stock })),
  );
  const { error } = await supabase.from("products").insert(productRows);
  if (error) return { error: error.message };
  const { error: variantError } = await supabase.from("variants").insert(variantRows);
  if (variantError) {
    await supabase.from("products").delete().in("id", productRows.map((p) => p.id)).eq("store_id", storeId);
    return { error: variantError.message };
  }
  return { error: null };
}

export type CheckoutItem = {
  variantId: string;
  size: string;
  stock: number;
  barcode: string;
  name: string;
  price: number;
  category: string;
  photo: string | null;
  commissionRate: number;
  returnBy: string | null;
};

export async function findVariantByBarcode(storeId: string, barcode: string): Promise<CheckoutItem | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("variants")
    .select("id, size, stock, barcode, products!inner(id, name, price, category, photos, bag_id, bags(commission_rate, return_by, status))")
    .eq("store_id", storeId)
    .eq("barcode", barcode)
    .maybeSingle();
  if (!data) return null;
  type BagRow = { commission_rate: number; return_by: string; status: BagStatus };
  type ProductRow = { name: string; price: number; category: string; photos: string[]; bags: BagRow | BagRow[] | null };
  const product = one(data.products as ProductRow | ProductRow[])!;
  const bag = one(product.bags);
  return {
    variantId: data.id as string,
    size: data.size as string,
    stock: data.stock as number,
    barcode: data.barcode as string,
    name: product.name,
    price: Number(product.price),
    category: product.category,
    photo: product.photos[0] ?? null,
    commissionRate: Number(bag?.commission_rate ?? 0),
    returnBy: bag?.status === "open" ? bag.return_by : null,
  };
}

export type BarcodeLookup =
  | { barcode: string; kind: "new" }
  | { barcode: string; kind: "existing"; variantId: string; name: string; size: string; stock: number; bagOpen: boolean; bagName: string | null };

export async function lookupBarcodes(storeId: string, barcodes: string[]): Promise<BarcodeLookup[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("variants")
    .select("id, size, stock, barcode, products!inner(name, bag_id, bags(name, status))")
    .eq("store_id", storeId)
    .in("barcode", barcodes);
  type BagRow = { name: string; status: BagStatus };
  type ProductRow = { name: string; bags: BagRow | BagRow[] | null };
  type Row = { id: string; size: string; stock: number; barcode: string; products: ProductRow | ProductRow[] };
  const found = new Map(((data ?? []) as Row[]).map((row) => [row.barcode, row]));
  return barcodes.map((barcode) => {
    const row = found.get(barcode);
    if (!row) return { barcode, kind: "new" as const };
    const product = one(row.products);
    const bag = one(product?.bags ?? null);
    return {
      barcode,
      kind: "existing" as const,
      variantId: row.id,
      name: product?.name ?? "Produto",
      size: row.size,
      stock: row.stock,
      bagOpen: !bag || bag.status === "open",
      bagName: bag?.name ?? null,
    };
  });
}

export async function findRegisteredBarcodes(storeId: string, barcodes: string[]) {
  if (barcodes.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("variants").select("barcode").eq("store_id", storeId).in("barcode", barcodes);
  return ((data ?? []) as { barcode: string }[]).map((row) => row.barcode);
}

export const MAX_STOCK = 999;

export async function addStockToOpenBags(storeId: string, additions: { variantId: string; quantity: number }[]) {
  if (additions.length === 0) return 0;
  const supabase = await createClient();
  const { data } = await supabase
    .from("variants")
    .select("id, stock, products!inner(bag_id, bags(status))")
    .eq("store_id", storeId)
    .in("id", additions.map((a) => a.variantId));
  type ProductRow = { bags: { status: BagStatus } | { status: BagStatus }[] | null };
  type Row = { id: string; stock: number; products: ProductRow | ProductRow[] };
  let added = 0;
  for (const row of (data ?? []) as Row[]) {
    const bag = one(one(row.products)?.bags ?? null);
    if (bag && bag.status !== "open") continue;
    const quantity = additions.find((a) => a.variantId === row.id)?.quantity ?? 0;
    const { error } = await supabase.from("variants").update({ stock: Math.min(MAX_STOCK, row.stock + quantity) }).eq("id", row.id).eq("store_id", storeId);
    if (!error) added += quantity;
  }
  return added;
}
