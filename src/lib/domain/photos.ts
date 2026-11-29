export const LARGE_SUFFIX = "__g.";
export const THUMB_SUFFIX = "__p.";

export function thumbnailUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.includes(LARGE_SUFFIX) ? url.replace(LARGE_SUFFIX, THUMB_SUFFIX) : url;
}

export const PHOTO_LIMITS = {
  product: { large: 1280, thumb: 480, quality: 0.8 },
  cover: { large: 1600, quality: 0.8 },
  logo: { large: 512, quality: 0.85, square: true },
} as const;

export type PhotoKind = keyof typeof PHOTO_LIMITS;

export const PHOTOS_BUCKET = "fotos";
