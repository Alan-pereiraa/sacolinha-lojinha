import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import { CONFIG_OK, IS_DEMO } from "@/lib/config";
import { STOREFRONT_REVALIDATE_SECONDS, storeTag } from "@/lib/cache-tags";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { toCamel, toSnake } from "@/lib/data/rows";
import { mergeCategories, storeCategories } from "@/lib/domain/segments";
import type { OwnStore, PrivateStoreSettings, Store } from "@/lib/types";

const PUBLIC_STORE_COLUMNS =
  "id, owner_id, name, slug, city, whatsapp, theme, font, photo_shape, logo_url, cover_url, " +
  "custom_color, announcement, hero_label, hero_title, hero_text, hero_button, " +
  "new_arrivals_title, about_title, about_text, contact_text, perks, sections, instagram, tiktok, segment, categories";

export type SessionUser = { id: string; email: string | null; name: string };

export const getMyStore = cache(async () => {
  if (!IS_DEMO && !CONFIG_OK) redirect("/status");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const user: SessionUser = {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? null,
    name: String(metadata.name ?? metadata.nome ?? ""),
  };

  const { data: row } = await supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle();
  if (!row) redirect("/cadastro?erro=sem-loja");

  return { user, store: toCamel<OwnStore>(row) };
});

export const getPublicStore = cache((slug: string) => {
  if (!IS_DEMO && !CONFIG_OK) return Promise.resolve(null);
  const normalized = slug.toLowerCase();
  return unstable_cache(
    async () => {
      const { data } = await createPublicClient().from("stores").select(PUBLIC_STORE_COLUMNS).eq("slug", normalized).maybeSingle();
      return data ? toCamel<Store>(data) : null;
    },
    ["public-store", normalized],
    { tags: [storeTag(normalized)], revalidate: STOREFRONT_REVALIDATE_SECONDS },
  )();
});

export type StoreChanges = Partial<Omit<Store, "id" | "ownerId" | "slug">> & Partial<PrivateStoreSettings>;

export async function updateStore(storeId: string, changes: StoreChanges) {
  const supabase = await createClient();
  const { sections, ...rest } = changes;
  const { error } = await supabase
    .from("stores")
    .update({ ...toSnake(rest), sections: sections ?? undefined })
    .eq("id", storeId);
  return { error: error?.message ?? null };
}

export async function isSlugAvailable(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_slug_available", { p_slug: slug });
  return { available: Boolean(data), error: error?.message ?? null };
}

export async function checkDatabaseConnection() {
  const { error } = await createPublicClient().rpc("is_slug_available", { p_slug: "connection-check" });
  return { error: error?.message ?? null };
}

export async function addStoreCategories(store: Pick<Store, "id" | "segment" | "categories">, added: string[]) {
  const merged = mergeCategories(storeCategories(store), added);
  if (!merged) return false;
  await updateStore(store.id, { categories: merged });
  return true;
}
