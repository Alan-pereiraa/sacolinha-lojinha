"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { productsTag, storeTag } from "@/lib/cache-tags";
import { listOpenBags } from "@/lib/data/bags";
import {
  addStockToOpenBags,
  createProductsBatch,
  deleteProduct,
  findRegisteredBarcodes,
  lookupBarcodes,
  saveProduct,
  type BarcodeLookup,
  type BatchProduct,
} from "@/lib/data/products";
import { addStoreCategories, getMyStore } from "@/lib/data/stores";
import { parseBRL } from "@/lib/domain/format";
import { isOneSize } from "@/lib/domain/sizes";
import { friendlyError } from "@/lib/errors";
import type { ActionState, OwnStore } from "@/lib/types";

const MAX_PHOTOS = 6;
const MAX_VARIANTS = 60;
const MAX_BATCH = 300;
const MAX_BARCODE_LENGTH = 64;
const MAX_STOCK = 999;

async function afterProductsChanged(store: OwnStore, categories: string[]) {
  if (await addStoreCategories(store, categories)) updateTag(storeTag(store.slug));
  updateTag(productsTag(store.id));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${store.slug}`, "layout");
}

const variantSchema = z.object({
  id: z.string().optional(),
  size: z.string().trim().max(20, "Tamanho muito longo.").optional().default(""),
  barcode: z.string().trim().max(MAX_BARCODE_LENGTH).optional(),
  stock: z.coerce.number().int().min(0).max(MAX_STOCK),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Dê um nome para o produto."),
  category: z.string().trim().min(1, "Escolha a categoria.").max(40, "Nome de categoria muito longo."),
  price: z
    .string()
    .transform(parseBRL)
    .refine((v) => Number.isFinite(v) && v >= 0, "Preço inválido."),
  color: z.string().trim().max(40).optional(),
  description: z.string().trim().max(600).optional(),
  visible: z.boolean(),
  bagId: z.string().optional(),
  photos: z.array(z.url()).max(MAX_PHOTOS),
  variants: z.array(variantSchema).min(1, "Informe o estoque do produto.").max(MAX_VARIANTS),
  then: z.enum(["list", "another"]).default("list"),
});

function validateVariants(variants: z.infer<typeof variantSchema>[]) {
  const barcodes = variants.map((v) => v.barcode).filter(Boolean);
  if (new Set(barcodes).size !== barcodes.length) return "Há códigos de barras repetidos entre os tamanhos.";
  if (variants.length > 1) {
    if (variants.some((v) => isOneSize(v.size))) return "Informe o tamanho de cada linha (ou marque “Sem tamanho”).";
    const sizes = variants.map((v) => v.size.toUpperCase());
    if (new Set(sizes).size !== sizes.length) return "Há tamanhos repetidos.";
  }
  return null;
}

export async function saveProductAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { store } = await getMyStore();
  let rawVariants: unknown;
  try {
    rawVariants = JSON.parse(String(form.get("variants") ?? "[]"));
  } catch {
    return { error: "Confira os tamanhos." };
  }

  const parsed = productSchema.safeParse({
    id: form.get("id") || undefined,
    name: form.get("name"),
    category: form.get("category"),
    price: String(form.get("price") ?? ""),
    color: form.get("color") || undefined,
    description: form.get("description") || undefined,
    visible: form.get("visible") === "on",
    bagId: String(form.get("bagId") ?? "") || undefined,
    photos: form.getAll("photos").map(String).filter(Boolean),
    variants: rawVariants,
    then: form.get("then") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const data = parsed.data;

  const variantError = validateVariants(data.variants);
  if (variantError) return { error: variantError };

  const openBags = await listOpenBags(store.id);
  const chosenBagId = openBags.find((b) => b.id === data.bagId)?.id;
  if (!data.id && openBags.length > 1 && !chosenBagId) return { error: "Escolha de qual sacola é este produto." };

  const saved = await saveProduct(store.id, {
    productId: data.id,
    bagId: chosenBagId ?? (data.id ? null : openBags[0]?.id ?? null),
    product: {
      name: data.name,
      category: data.category,
      price: data.price,
      color: data.color ?? null,
      description: data.description ?? null,
      visible: data.visible,
      photos: data.photos,
    },
    variants: data.variants.map((v) => ({ id: v.id, size: v.size, barcode: v.barcode || null, stock: v.stock })),
  });
  if (saved.error) return { error: friendlyError(saved.error) };

  await afterProductsChanged(store, [data.category]);

  if (data.then === "another") {
    const query = new URLSearchParams({
      ...(saved.bagId ? { sacola: saved.bagId } : {}),
      categoria: data.category,
      preco: data.price.toFixed(2).replace(".", ","),
      tam: data.variants.some((v) => !isOneSize(v.size)) ? "1" : "0",
      salvo: data.name,
      n: String(Date.now()),
    });
    redirect(`/painel/produtos/novo?${query.toString()}`);
  }
  redirect(`/painel/sacola?salvo=1${saved.bagId ? `&sacola=${saved.bagId}` : ""}`);
}

export async function deleteProductAction(productId: string) {
  const { store } = await getMyStore();
  await deleteProduct(store.id, productId);
  updateTag(productsTag(store.id));
  revalidatePath("/painel", "layout");
  redirect("/painel/sacola");
}

export async function lookupBarcodesAction(barcodes: string[]): Promise<BarcodeLookup[]> {
  const unique = [...new Set(barcodes.map((c) => String(c).trim()).filter((c) => c && c.length <= MAX_BARCODE_LENGTH))].slice(0, MAX_BATCH);
  if (unique.length === 0) return [];
  const { store } = await getMyStore();
  return lookupBarcodes(store.id, unique);
}

const priceInput = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "number" ? v : parseBRL(String(v))))
  .refine((v) => Number.isFinite(v) && v >= 0 && v < 1_000_000, "Preço inválido.");

const scanBatchSchema = z.object({
  bagId: z.string().optional(),
  visible: z.boolean(),
  newItems: z
    .array(
      z.object({
        barcode: z.string().trim().min(1).max(MAX_BARCODE_LENGTH),
        quantity: z.number().int().min(1).max(MAX_STOCK),
        name: z.string().trim().min(2, "Dê nome a todos os produtos.").max(80),
        price: priceInput,
        category: z.string().trim().min(1).max(40),
        size: z.string().trim().max(20).optional().default(""),
      }),
    )
    .max(MAX_BATCH),
  stockAdditions: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_STOCK) })).max(MAX_BATCH),
});

type ScanItem = z.infer<typeof scanBatchSchema>["newItems"][number];

function groupBySameProduct(items: ScanItem[]) {
  const groups = new Map<string, ScanItem[]>();
  items.forEach((item, i) => {
    const key = isOneSize(item.size) ? `line-${i}` : `${item.name.toLowerCase().replace(/\s+/g, " ")}|${item.price}|${item.category.toLowerCase()}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });
  return [...groups.values()];
}

export async function saveScanBatchAction(input: z.input<typeof scanBatchSchema>) {
  const parsed = scanBatchSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os produtos." };
  const data = parsed.data;
  const { store } = await getMyStore();

  const openBags = await listOpenBags(store.id);
  const bagId = openBags.find((b) => b.id === data.bagId)?.id ?? (openBags.length === 1 ? openBags[0].id : null);
  if (data.newItems.length && openBags.length > 1 && !bagId) return { error: "Escolha de qual sacola são os produtos." };

  const barcodes = data.newItems.map((n) => n.barcode);
  if (new Set(barcodes).size !== barcodes.length) return { error: "Há códigos repetidos na lista." };
  const registered = await findRegisteredBarcodes(store.id, barcodes);
  if (registered.length) return { error: `Já cadastrado: ${registered.slice(0, 3).join(", ")}${registered.length > 3 ? "…" : ""}. Bipe de novo para somar ao estoque.` };

  const groups = groupBySameProduct(data.newItems);
  for (const items of groups) {
    const sizes = items.map((n) => n.size.toUpperCase());
    if (new Set(sizes).size !== sizes.length) return { error: `“${items[0].name}” tem o mesmo tamanho em duas etiquetas. Confira os tamanhos.` };
  }

  const products: BatchProduct[] = groups.map((items) => ({
    name: items[0].name,
    category: items[0].category,
    price: items[0].price,
    variants: items.map((n) => ({ size: isOneSize(n.size) ? n.size : n.size.toUpperCase(), barcode: n.barcode, stock: n.quantity })),
  }));
  if (products.length) {
    const { error } = await createProductsBatch(store.id, bagId, data.visible, products);
    if (error) return { error: friendlyError(error) };
  }

  const added = await addStockToOpenBags(store.id, data.stockAdditions);

  await afterProductsChanged(store, data.newItems.map((n) => n.category));
  return { ok: true as const, productCount: products.length, unitCount: data.newItems.reduce((sum, n) => sum + n.quantity, 0), addedCount: added, bagId };
}
