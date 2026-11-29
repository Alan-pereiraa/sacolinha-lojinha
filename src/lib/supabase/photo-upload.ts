"use client";

import { createClient } from "@/lib/supabase/client";
import { IS_DEMO } from "@/lib/config";
import { LARGE_SUFFIX, PHOTOS_BUCKET, PHOTO_LIMITS, THUMB_SUFFIX, type PhotoKind } from "@/lib/domain/photos";

const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;
const THUMB_QUALITY = 0.75;
const ONE_YEAR_SECONDS = "31536000";

function draw(bitmap: ImageBitmap, maxSide: number, square = false) {
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = square ? (bitmap.width - side) / 2 : 0;
  const sy = square ? (bitmap.height - side) / 2 : 0;
  const sw = square ? side : bitmap.width;
  const sh = square ? side : bitmap.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function compress(canvas: HTMLCanvasElement, quality: number): Promise<{ blob: Blob; extension: string }> {
  const encode = (type: string, q: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
  const webp = await encode("image/webp", quality);
  if (webp && webp.type === "image/webp") return { blob: webp, extension: "webp" };
  const jpeg = await encode("image/jpeg", Math.min(0.85, quality + 0.02));
  if (!jpeg) throw new Error("Não deu para processar a foto.");
  return { blob: jpeg, extension: "jpg" };
}

async function open(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Escolha uma imagem (JPG, PNG ou WebP).");
  if (file.size > MAX_ORIGINAL_BYTES) throw new Error("Essa foto é grande demais. Escolha uma de até 25 MB.");
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não deu para abrir essa foto. Tente tirar um print ou escolher outra.");
  }
}

export async function uploadPhoto(file: File, storeId: string, kind: PhotoKind) {
  if (IS_DEMO) {
    throw new Error("O envio de fotos fica desligado na demonstração. Ele funciona com o Supabase configurado.");
  }
  const bitmap = await open(file);
  const limits = PHOTO_LIMITS[kind];
  const id = crypto.randomUUID();
  const folder = kind === "product" ? "produtos" : "marca";
  const supabase = createClient();

  const versions: { path: string; blob: Blob; mimeType: string }[] = [];
  const large = await compress(draw(bitmap, limits.large, "square" in limits && limits.square), limits.quality);
  const largeName = kind === "product" ? `${id}${LARGE_SUFFIX}${large.extension}` : `${id}.${large.extension}`;
  versions.push({ path: `${storeId}/${folder}/${largeName}`, blob: large.blob, mimeType: large.blob.type });
  if (kind === "product") {
    const thumb = await compress(draw(bitmap, PHOTO_LIMITS.product.thumb), THUMB_QUALITY);
    versions.push({ path: `${storeId}/${folder}/${id}${THUMB_SUFFIX}${thumb.extension}`, blob: thumb.blob, mimeType: thumb.blob.type });
  }
  bitmap.close();

  const results = await Promise.all(
    versions.map((v) =>
      supabase.storage.from(PHOTOS_BUCKET).upload(v.path, v.blob, { contentType: v.mimeType, cacheControl: ONE_YEAR_SECONDS, upsert: false }),
    ),
  );
  if (results.some((r) => r.error)) throw new Error("Não deu para enviar a foto. Tente de novo.");
  return supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(versions[0].path).data.publicUrl;
}
