"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { storeTag } from "@/lib/cache-tags";
import { getMyStore, updateStore } from "@/lib/data/stores";
import { normalizeWhatsapp } from "@/lib/domain/format";
import { MAX_CATEGORIES, SEGMENT_IDS } from "@/lib/domain/segments";
import { MAX_PERKS } from "@/lib/domain/storefront-content";
import { FONT_IDS, HEX_COLOR, PHOTO_SHAPE_IDS, THEME_IDS } from "@/lib/domain/themes";
import { friendlyError } from "@/lib/errors";
import type { ActionState } from "@/lib/types";

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");
const socialHandle = z
  .string()
  .trim()
  .transform((v) => v.replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i, "").replace(/^@/, "").replace(/\/.*$/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), "Usuário de rede social inválido.")
  .optional()
  .default("");

const brandingSchema = z.object({
  name: z.string().trim().min(2, "Dê um nome para a loja.").max(60),
  city: z.string().trim().max(60).optional(),
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "")).refine((v) => v.length >= 10 && v.length <= 13, "WhatsApp inválido."),
  theme: z.enum(THEME_IDS),
  customColor: z.union([z.string().regex(HEX_COLOR), z.literal("")]).optional().default(""),
  font: z.enum(FONT_IDS),
  photoShape: z.enum(PHOTO_SHAPE_IDS),
  segment: z.enum(SEGMENT_IDS),
  logoUrl: z.union([z.url(), z.literal("")]).optional(),
  coverUrl: z.union([z.url(), z.literal("")]).optional(),
  announcement: optionalText(140),
  heroLabel: optionalText(40),
  heroTitle: optionalText(90),
  heroText: optionalText(240),
  heroButton: optionalText(30),
  newArrivalsTitle: optionalText(60),
  aboutTitle: optionalText(60),
  aboutText: optionalText(1200),
  contactText: optionalText(160),
  instagram: socialHandle,
  tiktok: socialHandle,
});

const sectionsSchema = z.array(z.object({ id: z.enum(["hero", "perks", "new_arrivals", "about", "contact"]), visible: z.boolean() })).max(10);
const categoriesSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(MAX_CATEGORIES, "No máximo 30 categorias.")
  .transform((list) => list.filter((c, i) => list.findIndex((x) => x.toLowerCase() === c.toLowerCase()) === i));
const perksSchema = z.array(z.object({ title: z.string().trim().max(40), text: z.string().trim().max(80) })).max(MAX_PERKS);

const orNull = (value: string | undefined) => (value && value.trim() ? value.trim() : null);

export async function saveBrandingAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { store } = await getMyStore();
  const parsed = brandingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  let sections: z.infer<typeof sectionsSchema>;
  let perks: z.infer<typeof perksSchema>;
  let categories: z.infer<typeof categoriesSchema>;
  try {
    categories = categoriesSchema.parse(JSON.parse(String(form.get("categories") ?? "[]")));
    sections = sectionsSchema.parse(JSON.parse(String(form.get("sections") ?? "[]")));
    perks = perksSchema.parse(JSON.parse(String(form.get("perks") ?? "[]"))).filter((p) => p.title);
  } catch {
    return { error: "Confira as categorias, as seções e as vantagens." };
  }
  const data = parsed.data;
  const { error } = await updateStore(store.id, {
    name: data.name,
    city: orNull(data.city),
    whatsapp: normalizeWhatsapp(data.whatsapp),
    theme: data.theme,
    customColor: orNull(data.customColor),
    font: data.font,
    photoShape: data.photoShape,
    segment: data.segment,
    categories: categories.length ? categories : null,
    logoUrl: orNull(data.logoUrl),
    coverUrl: orNull(data.coverUrl),
    announcement: data.announcement,
    heroLabel: orNull(data.heroLabel),
    heroTitle: orNull(data.heroTitle),
    heroText: orNull(data.heroText),
    heroButton: orNull(data.heroButton),
    newArrivalsTitle: orNull(data.newArrivalsTitle),
    aboutTitle: orNull(data.aboutTitle),
    aboutText: orNull(data.aboutText),
    contactText: orNull(data.contactText),
    instagram: orNull(data.instagram),
    tiktok: orNull(data.tiktok),
    sections,
    perks,
  });
  if (error) return { error: friendlyError(error) };
  updateTag(storeTag(store.slug));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${store.slug}`, "layout");
  return { ok: "Loja salva! A vitrine já está atualizada." };
}
