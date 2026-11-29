import { formatBRL } from "@/lib/domain/format";
import { isOneSize, sortBySize } from "@/lib/domain/sizes";
import type { Product } from "@/lib/types";

export const MAX_PRODUCTS_PER_BROADCAST = 15;
export const MIN_DELAY_BETWEEN_MESSAGES_MS = 3000;
export const MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS = 4000;

export function productCaption(product: Pick<Product, "name" | "price" | "variants">, storeName: string, link: string) {
  const sizes = sortBySize(product.variants.filter((v) => v.stock > 0 && !isOneSize(v.size))).map((v) => v.size);
  return [
    `✨ *Novidade na ${storeName}*`,
    ``,
    `*${product.name}*`,
    sizes.length ? `Tamanhos: ${sizes.join(" · ")}` : null,
    `💰 ${formatBRL(product.price)}`,
    ``,
    `Quer a sua? Me chama no privado ou veja aqui: ${link}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
