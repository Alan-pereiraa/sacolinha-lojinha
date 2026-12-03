import { formatBRL } from "@/lib/domain/format";
import { isOneSize, sortBySize } from "@/lib/domain/sizes";
import type { Product } from "@/lib/types";

export const MAX_PRODUCTS_PER_BROADCAST = 15;
export const MIN_DELAY_BETWEEN_MESSAGES_MS = 3000;
export const MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS = 4000;
export const DELAY_AFTER_OPENING_MESSAGE_MS = 2500;
export const MAX_OPENING_MESSAGE_LENGTH = 1000;

export function estimatedBroadcastSeconds(productCount: number, hasOpeningMessage: boolean) {
  if (productCount <= 0) return 0;
  const averageDelayMs = MIN_DELAY_BETWEEN_MESSAGES_MS + MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS / 2;
  const openingMs = hasOpeningMessage ? DELAY_AFTER_OPENING_MESSAGE_MS : 0;
  return Math.ceil((openingMs + productCount * averageDelayMs) / 1000);
}

export function durationLabel(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  return `${Math.round(seconds / 60)} min`;
}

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
