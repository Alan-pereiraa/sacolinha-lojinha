import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { IS_DEMO } from "@/lib/config";
import { STOREFRONT_PAGE_SIZE, STOREFRONT_REVALIDATE_SECONDS, productsTag } from "@/lib/cache-tags";
import { createPublicClient } from "@/lib/supabase/public";
import { toCamel } from "@/lib/data/rows";
import { stripAccents } from "@/lib/domain/format";
import type { Product } from "@/lib/types";

const PRODUCT_COLUMNS = "id, name, category, price, photos, color, description, created_at";

function toProduct(row: unknown): Product {
  const product = toCamel<Product>(row);
  return { ...product, price: Number(product.price), variants: product.variants ?? [] };
}

export type StorefrontSummaryItem = { id: string; category: string; createdAt: string };

export const getStorefrontSummary = cache((storeId: string) =>
  unstable_cache(
    async (): Promise<StorefrontSummaryItem[]> => {
      const { data } = await createPublicClient()
        .from("products")
        .select("id, category, created_at, variants!inner(stock)")
        .eq("store_id", storeId)
        .eq("visible", true)
        .gt("variants.stock", 0)
        .order("created_at", { ascending: false });
      type Row = { id: string; category: string; created_at: string; variants: { stock: number }[] };
      return ((data ?? []) as Row[])
        .filter((row) => row.variants.some((v) => v.stock > 0))
        .map((row) => ({ id: row.id, category: row.category, createdAt: row.created_at }));
    },
    ["storefront-summary", storeId],
    { tags: [productsTag(storeId)], revalidate: STOREFRONT_REVALIDATE_SECONDS },
  )(),
);

const searchableText = (p: Product) => stripAccents(`${p.name} ${p.color ?? ""} ${p.description ?? ""}`);

export const getStorefrontPage = cache((storeId: string, category: string | null, search: string, page: number) =>
  unstable_cache(
    async () => {
      const start = (page - 1) * STOREFRONT_PAGE_SIZE;

      if (IS_DEMO) {
        const { data } = await createPublicClient()
          .from("products")
          .select(`${PRODUCT_COLUMNS}, variants(id, size, stock)`)
          .eq("store_id", storeId)
          .eq("visible", true)
          .order("created_at", { ascending: false });
        const term = stripAccents(search);
        const all = ((data ?? []) as unknown[])
          .map(toProduct)
          .map((p) => ({ ...p, variants: p.variants.filter((v) => v.stock > 0) }))
          .filter((p) => p.variants.length > 0)
          .filter((p) => !category || p.category === category)
          .filter((p) => !term || searchableText(p).includes(term));
        return { products: all.slice(start, start + STOREFRONT_PAGE_SIZE), total: all.length };
      }

      let query = createPublicClient()
        .from("products")
        .select(`${PRODUCT_COLUMNS}, variants!inner(id, size, stock)`, { count: "exact" })
        .eq("store_id", storeId)
        .eq("visible", true)
        .gt("variants.stock", 0);
      if (category) query = query.eq("category", category);
      const term = search.replace(/[,()*%"\\:]/g, " ").trim();
      if (term) query = query.or(`name.ilike.*${term}*,color.ilike.*${term}*,description.ilike.*${term}*`);
      const { data, count } = await query.order("created_at", { ascending: false }).range(start, start + STOREFRONT_PAGE_SIZE - 1);
      return { products: ((data ?? []) as unknown[]).map(toProduct), total: count ?? 0 };
    },
    ["storefront-page", storeId, category ?? "", search, String(page)],
    { tags: [productsTag(storeId)], revalidate: STOREFRONT_REVALIDATE_SECONDS },
  )(),
);

export const getPublicProduct = cache((storeId: string, productId: string) =>
  unstable_cache(
    async () => {
      const { data } = await createPublicClient()
        .from("products")
        .select(`${PRODUCT_COLUMNS}, variants(id, size, stock)`)
        .eq("store_id", storeId)
        .eq("id", productId)
        .eq("visible", true)
        .maybeSingle();
      return data ? toProduct(data) : null;
    },
    ["public-product", storeId, productId],
    { tags: [productsTag(storeId)], revalidate: STOREFRONT_REVALIDATE_SECONDS },
  )(),
);
