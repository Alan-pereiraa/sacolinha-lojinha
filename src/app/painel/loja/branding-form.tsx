"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { uploadPhoto } from "@/lib/supabase/photo-upload";
import { FONTS, FONT_IDS, HEX_COLOR, PHOTO_SHAPES, PHOTO_SHAPE_IDS, THEMES, THEME_IDS, contrastWithWhite, storeStyle, type FontId, type PhotoShapeId, type ThemeId } from "@/lib/domain/themes";
import { DEFAULT_PERKS, DEFAULT_TEXTS, MAX_PERKS, SECTION_INFO, storefrontContent } from "@/lib/domain/storefront-content";
import { MAX_CATEGORIES, SEGMENTS, SEGMENT_IDS, storeCategories, storeSegment, type SegmentId } from "@/lib/domain/segments";
import { whatsappLink } from "@/lib/domain/format";
import type { Perk, Product, Section, Store } from "@/lib/types";
import { AnnouncementBar, SocialLinks, StoreProfile, StorefrontSections } from "@/components/storefront/sections";
import { CloseIcon, UploadIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { saveBrandingAction } from "./actions";

const PREVIEW_WIDTH = 1240;
const PREVIEW_PRODUCTS = 10;
const MIN_READABLE_CONTRAST = 4.5;
const COPIED_FEEDBACK_MS = 2000;

type Texts = Record<keyof typeof DEFAULT_TEXTS, string>;

const TEXT_FIELDS: { key: keyof Texts; label: string; max: number; multiline?: boolean; hint?: string }[] = [
  { key: "announcement", label: "Faixa do topo", max: 140, hint: "Deixe vazio para tirar a faixa." },
  { key: "heroLabel", label: "Destaque · etiqueta", max: 40 },
  { key: "heroTitle", label: "Destaque · título", max: 90 },
  { key: "heroText", label: "Destaque · texto", max: 240, multiline: true },
  { key: "heroButton", label: "Destaque · botão", max: 30 },
  { key: "newArrivalsTitle", label: "Título dos produtos", max: 60 },
  { key: "aboutTitle", label: "Sobre mim · título", max: 60 },
  { key: "aboutText", label: "Sobre mim · texto", max: 1200, multiline: true, hint: "A seção só aparece com texto." },
  { key: "contactText", label: "Faixa do WhatsApp · texto", max: 160 },
];

function Group({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="panel group">
      <summary className="flex cursor-pointer list-none items-center justify-between font-bold">
        {title}
        <span className="text-primary transition group-open:rotate-45" aria-hidden="true">+</span>
      </summary>
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </details>
  );
}

function swap<T>(list: T[], i: number, j: number) {
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function BrandingForm({ store, products, siteUrl }: { store: Store; products: Product[]; siteUrl: string }) {
  const [state, action, saving] = useActionState(saveBrandingAction, undefined);
  const [name, setName] = useState(store.name);
  const [theme, setTheme] = useState<ThemeId>(store.theme as ThemeId);
  const [customColor, setCustomColor] = useState(store.customColor ?? "");
  const [font, setFont] = useState<FontId>(store.font as FontId);
  const [photoShape, setPhotoShape] = useState<PhotoShapeId>(store.photoShape as PhotoShapeId);
  const [logoUrl, setLogoUrl] = useState(store.logoUrl ?? "");
  const [coverUrl, setCoverUrl] = useState(store.coverUrl ?? "");
  const [instagram, setInstagram] = useState(store.instagram ?? "");
  const [tiktok, setTiktok] = useState(store.tiktok ?? "");
  const [segment, setSegment] = useState<SegmentId>(storeSegment(store));
  const [categories, setCategories] = useState<string[]>(storeCategories(store));
  const [newCategory, setNewCategory] = useState("");
  const suggested = SEGMENTS[segment].categories;
  const usingSuggested = categories.length === suggested.length && categories.every((c, i) => c === suggested[i]);

  function changeSegment(next: SegmentId) {
    if (usingSuggested || categories.length === 0) setCategories(SEGMENTS[next].categories);
    setSegment(next);
  }

  function addCategory() {
    const category = newCategory.trim().slice(0, 40);
    if (!category || categories.some((c) => c.toLowerCase() === category.toLowerCase())) return setNewCategory("");
    setCategories((list) => [...list, category].slice(0, MAX_CATEGORIES));
    setNewCategory("");
  }

  const moveCategory = (i: number, direction: -1 | 1) =>
    setCategories((list) => {
      const j = i + direction;
      return j < 0 || j >= list.length ? list : swap(list, i, j);
    });

  const [texts, setTexts] = useState<Texts>({
    announcement: store.announcement ?? DEFAULT_TEXTS.announcement,
    heroLabel: store.heroLabel ?? "",
    heroTitle: store.heroTitle ?? "",
    heroText: store.heroText ?? "",
    heroButton: store.heroButton ?? "",
    newArrivalsTitle: store.newArrivalsTitle ?? "",
    aboutTitle: store.aboutTitle ?? "",
    aboutText: store.aboutText ?? "",
    contactText: store.contactText ?? "",
  });
  const [sections, setSections] = useState<Section[]>(() => storefrontContent(store).sections);
  const [perks, setPerks] = useState<Perk[]>(() => {
    const saved = Array.isArray(store.perks) ? store.perks : DEFAULT_PERKS;
    return [...saved, ...Array(MAX_PERKS).fill({ title: "", text: "" })].slice(0, MAX_PERKS);
  });
  const [uploading, setUploading] = useState<"" | "logo" | "cover">("");
  const [photoError, setPhotoError] = useState("");
  const [copied, setCopied] = useState(false);

  const previewBox = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  useEffect(() => {
    const element = previewBox.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setZoom(Math.min(1, entry.contentRect.width / PREVIEW_WIDTH)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const storeUrl = `${siteUrl}/${store.slug}`;
  const validColor = HEX_COLOR.test(customColor);
  const lowContrast = validColor && contrastWithWhite(customColor) < MIN_READABLE_CONTRAST;

  async function upload(file: File | undefined, kind: "logo" | "cover") {
    if (!file) return;
    setPhotoError("");
    setUploading(kind);
    try {
      const url = await uploadPhoto(file, store.id, kind);
      if (kind === "logo") setLogoUrl(url);
      else setCoverUrl(url);
    } catch (e) {
      setPhotoError((e as Error).message);
    } finally {
      setUploading("");
    }
  }

  const moveSection = (i: number, direction: -1 | 1) =>
    setSections((list) => {
      const j = i + direction;
      return j < 1 || j >= list.length || i < 1 ? list : swap(list, i, j);
    });

  const previewStore: Store = {
    ...store,
    name: name || "Sua loja",
    theme,
    customColor: validColor ? customColor : null,
    font,
    photoShape,
    logoUrl: logoUrl || null,
    coverUrl: coverUrl || null,
    instagram: instagram.replace(/^@/, "") || null,
    tiktok: tiktok.replace(/^@/, "") || null,
    ...texts,
    sections,
    perks: perks.filter((p) => p.title.trim()),
    segment,
    categories,
  };
  const content = storefrontContent(previewStore);
  const fontClass = FONTS[font].className;

  return (
    <form action={action} className="flex flex-wrap items-start gap-6">
      <input type="hidden" name="theme" value={theme} />
      <input type="hidden" name="customColor" value={validColor ? customColor : ""} />
      <input type="hidden" name="font" value={font} />
      <input type="hidden" name="photoShape" value={photoShape} />
      <input type="hidden" name="logoUrl" value={logoUrl} />
      <input type="hidden" name="coverUrl" value={coverUrl} />
      <input type="hidden" name="sections" value={JSON.stringify(sections)} />
      <input type="hidden" name="perks" value={JSON.stringify(perks)} />
      <input type="hidden" name="segment" value={segment} />
      <input type="hidden" name="categories" value={JSON.stringify(usingSuggested ? [] : categories)} />

      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
        {state?.error && <Notice kind="error">{state.error}</Notice>}
        {state?.ok && <Notice kind="success">{state.ok}</Notice>}

        <Group title="Identidade" open>
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome da loja</Label>
            <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-[1_1_180px] flex-col gap-2">
              <Label htmlFor="whatsapp">WhatsApp da loja</Label>
              <Input id="whatsapp" name="whatsapp" defaultValue={store.whatsapp ?? ""} required inputMode="tel" />
            </div>
            <div className="flex flex-[1_1_180px] flex-col gap-2">
              <Label htmlFor="city">Cidade</Label>
              <Input id="city" name="city" defaultValue={store.city ?? ""} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-md bg-muted px-3.5 py-3">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{storeUrl}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`${window.location.origin}/${store.slug}`);
                setCopied(true);
                setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
              }}
              className="h-9 rounded-full bg-card px-3.5 text-[13px] font-bold text-primary"
            >
              {copied ? "Copiado!" : "Copiar link"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(["logo", "cover"] as const).map((kind) => (
              <label key={kind} className="flex h-22 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border-[1.5px] border-dashed border-primary text-[13px] font-bold text-primary">
                <UploadIcon />
                {uploading === kind ? "Enviando…" : kind === "logo" ? (logoUrl ? "Trocar logo" : "Enviar logo") : coverUrl ? "Trocar capa" : "Foto de capa"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], kind)} />
              </label>
            ))}
          </div>
          {(logoUrl || coverUrl) && (
            <div className="flex gap-4 text-[13px]">
              {logoUrl && <button type="button" onClick={() => setLogoUrl("")} className="font-semibold text-muted-foreground underline">Tirar logo</button>}
              {coverUrl && <button type="button" onClick={() => setCoverUrl("")} className="font-semibold text-muted-foreground underline">Tirar capa</button>}
            </div>
          )}
          {photoError && <p className="text-sm font-semibold text-primary">{photoError}</p>}
        </Group>

        <Group title="O que você vende" open>
          <div className="flex flex-col gap-2">
            <Label htmlFor="segment">Segmento</Label>
            <NativeSelect id="segment" value={segment} onChange={(e) => changeSegment(e.target.value as SegmentId)} className="w-full">
              {SEGMENT_IDS.map((id) => (
                <option key={id} value={id}>{SEGMENTS[id].label} ({SEGMENTS[id].example})</option>
              ))}
            </NativeSelect>
            <span className="text-[12px] text-muted-foreground">
              {SEGMENTS[segment].hasSizes
                ? "Produtos novos começam com tamanhos (dá para marcar “Sem tamanho” em cada um)."
                : "Produtos novos começam sem tamanho: só código de barras e quantidade."}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="field-label">Categorias da vitrine</span>
            <ul className="flex flex-col gap-1.5">
              {categories.map((category, i) => (
                <li key={category} className="flex items-center gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{category}</span>
                  <button type="button" aria-label={`Subir ${category}`} disabled={i === 0} onClick={() => moveCategory(i, -1)} className="flex size-8 items-center justify-center rounded-sm font-bold hover:bg-muted disabled:opacity-30">↑</button>
                  <button type="button" aria-label={`Descer ${category}`} disabled={i === categories.length - 1} onClick={() => moveCategory(i, 1)} className="flex size-8 items-center justify-center rounded-sm font-bold hover:bg-muted disabled:opacity-30">↓</button>
                  <button type="button" aria-label={`Tirar ${category}`} onClick={() => setCategories((list) => list.filter((c) => c !== category))} className="flex size-8 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                    <CloseIcon size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <label htmlFor="new-category" className="sr-only">Nova categoria</label>
              <Input
                id="new-category"
                value={newCategory}
                maxLength={40}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCategory();
                  }
                }}
                placeholder="Nova categoria, ex.: Camisas de time"
                className="h-11"
              />
              <Button variant="outline" type="button" onClick={addCategory} className="h-11 shrink-0 px-4">Adicionar</Button>
            </div>
            {!usingSuggested && (
              <button type="button" onClick={() => setCategories(suggested)} className="self-start text-[13px] font-semibold text-muted-foreground underline">
                Usar as sugeridas para {SEGMENTS[segment].label}
              </button>
            )}
            <span className="text-[12px] text-muted-foreground">Na vitrine só aparecem as categorias que têm produtos. Ao cadastrar um produto você também pode criar uma categoria nova.</span>
          </div>
        </Group>

        <Group title="Cores e estilo" open>
          <span className="field-label">Cor da loja</span>
          <div className="flex flex-wrap gap-4">
            {THEME_IDS.map((id) => {
              const selected = !validColor && id === theme;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setTheme(id);
                    setCustomColor("");
                  }}
                  className="flex min-w-15 flex-col items-center gap-1.5 text-[13px] font-semibold"
                >
                  <span
                    className="flex size-13 items-center justify-center rounded-full"
                    style={{ background: THEMES[id].colors.petal, boxShadow: selected ? `0 0 0 3px #fff, 0 0 0 5px ${THEMES[id].colors.deep}` : "none" }}
                  >
                    <span className="size-5 rounded-full" style={{ background: THEMES[id].colors.deep }} />
                  </span>
                  {THEMES[id].label}
                </button>
              );
            })}
            <label className="flex min-w-15 cursor-pointer flex-col items-center gap-1.5 text-[13px] font-semibold">
              <span
                className="relative flex size-13 items-center justify-center overflow-hidden rounded-full"
                style={{
                  background: validColor ? customColor : "conic-gradient(#e11d48, #f59e0b, #10b981, #3b82f6, #8b5cf6, #e11d48)",
                  boxShadow: validColor ? `0 0 0 3px #fff, 0 0 0 5px ${customColor}` : "none",
                }}
              >
                <input type="color" aria-label="Escolher qualquer cor" value={validColor ? customColor : "#7c3aed"} onChange={(e) => setCustomColor(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
              </span>
              Qualquer cor
            </label>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="color-hex" className="text-sm">Código da cor</label>
            <Input
              id="color-hex"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value.startsWith("#") || !e.target.value ? e.target.value : `#${e.target.value}`)}
              placeholder="#7C3AED"
              maxLength={7}
              className="h-10 w-32 px-3 font-mono"
            />
          </div>
          {lowContrast && (
            <p className="text-[13px] text-muted-foreground">Essa cor é clara para texto branco. A vitrine usa um tom mais escuro dela nos botões, para continuar legível.</p>
          )}

          <span className="field-label">Estilo das letras</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FONT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === font}
                onClick={() => setFont(id)}
                className={`flex h-18 flex-col items-center justify-center rounded-md border-[1.5px] ${id === font ? "border-foreground bg-muted" : "border-border bg-card"}`}
              >
                <span className={`text-xl ${FONTS[id].className}`}>Aa</span>
                <span className="text-[12px] font-semibold text-muted-foreground">{FONTS[id].label}</span>
              </button>
            ))}
          </div>

          <span className="field-label">Formato (fotos, botões e cartões)</span>
          <div className="grid grid-cols-3 gap-2">
            {PHOTO_SHAPE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === photoShape}
                onClick={() => setPhotoShape(id)}
                className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-md border-[1.5px] text-[12px] font-semibold ${id === photoShape ? "border-foreground bg-muted" : "border-border bg-card"}`}
              >
                <span className={`h-9 w-7 bg-[#BDBDBD] ${PHOTO_SHAPES[id].thumb}`} />
                {PHOTO_SHAPES[id].label}
              </button>
            ))}
          </div>
        </Group>

        <Group title="Seções da vitrine">
          <p className="-mt-2 text-[13px] text-muted-foreground">Os produtos vêm logo depois do perfil. Ligue, desligue e mude a ordem do resto.</p>
          <ul className="flex flex-col gap-2">
            {sections.map((section, i) => {
              const info = SECTION_INFO[section.id];
              return (
                <li key={section.id} className={`flex items-center gap-3 rounded-md border-[1.5px] px-3.5 py-2.5 ${section.visible ? "border-border bg-card" : "border-dashed border-border bg-background"}`}>
                  <input
                    type="checkbox"
                    aria-label={`Mostrar ${info.label}`}
                    checked={section.visible}
                    disabled={section.id === "new_arrivals"}
                    onChange={() => setSections((list) => list.map((s) => (s.id === section.id ? { ...s, visible: !s.visible } : s)))}
                    className="size-5 shrink-0 accent-primary"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`font-semibold ${section.visible ? "" : "text-muted-foreground"}`}>{info.label}</span>
                    <span className="truncate text-[12px] text-muted-foreground">{info.description}</span>
                  </span>
                  <span className="flex gap-1">
                    <button type="button" aria-label={`Subir ${info.label}`} disabled={i <= 1} onClick={() => moveSection(i, -1)} className="flex size-9 items-center justify-center rounded-sm bg-muted font-bold text-foreground disabled:opacity-30">↑</button>
                    <button type="button" aria-label={`Descer ${info.label}`} disabled={i === 0 || i === sections.length - 1} onClick={() => moveSection(i, 1)} className="flex size-9 items-center justify-center rounded-sm bg-muted font-bold text-foreground disabled:opacity-30">↓</button>
                  </span>
                </li>
              );
            })}
          </ul>
        </Group>

        <Group title="Textos">
          <p className="-mt-2 text-[13px] text-muted-foreground">
            Vazio usa o texto padrão. Coloque uma palavra entre <strong>*asteriscos*</strong> para ela ficar em itálico na cor da loja.
          </p>
          {TEXT_FIELDS.map((field) => (
            <div key={field.key} className="flex flex-col gap-1.5">
              <Label htmlFor={field.key}>{field.label}</Label>
              {field.multiline ? (
                <Textarea
                  id={field.key}
                  name={field.key}
                  rows={field.key === "aboutText" ? 5 : 3}
                  maxLength={field.max}
                  value={texts[field.key]}
                  onChange={(e) => setTexts((t) => ({ ...t, [field.key]: e.target.value }))}
                  placeholder={DEFAULT_TEXTS[field.key] || "Conte um pouco sobre você e a sua loja"}
                  className="text-sm"
                />
              ) : (
                <Input
                  id={field.key}
                  name={field.key}
                  maxLength={field.max}
                  value={texts[field.key]}
                  onChange={(e) => setTexts((t) => ({ ...t, [field.key]: e.target.value }))}
                  placeholder={DEFAULT_TEXTS[field.key]}
                />
              )}
              {field.hint && <span className="text-[12px] text-muted-foreground">{field.hint}</span>}
            </div>
          ))}
        </Group>

        <Group title="Vantagens">
          <p className="-mt-2 text-[13px] text-muted-foreground">Até 4. Deixe o título vazio para tirar uma.</p>
          {perks.map((perk, i) => (
            <div key={i} className="flex flex-wrap gap-2 rounded-md bg-background p-3">
              <label className="sr-only" htmlFor={`perk-title-${i}`}>Vantagem {i + 1}: título</label>
              <Input
                id={`perk-title-${i}`}
                value={perk.title}
                maxLength={40}
                onChange={(e) => setPerks((list) => list.map((p, j) => (j === i ? { ...p, title: e.target.value } : p)))}
                placeholder="Título"
                className="h-11 flex-[1_1_140px]"
              />
              <label className="sr-only" htmlFor={`perk-text-${i}`}>Vantagem {i + 1}: texto</label>
              <Input
                id={`perk-text-${i}`}
                value={perk.text}
                maxLength={80}
                onChange={(e) => setPerks((list) => list.map((p, j) => (j === i ? { ...p, text: e.target.value } : p)))}
                placeholder="Texto curto"
                className="h-11 flex-[2_1_180px]"
              />
            </div>
          ))}
        </Group>

        <Group title="Redes sociais">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="instagram">Instagram</Label>
            <Input id="instagram" name="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@sualoja" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tiktok">TikTok</Label>
            <Input id="tiktok" name="tiktok" value={tiktok} onChange={(e) => setTiktok(e.target.value)} placeholder="@sualoja" />
          </div>
        </Group>

        <Button disabled={saving || !!uploading} className="h-14 text-base">
          {saving ? "Salvando…" : "Salvar e publicar"}
        </Button>
      </div>

      <section aria-label="Prévia da vitrine" className="min-w-0 flex-[2_1_460px] overflow-hidden rounded-md border border-border bg-card lg:sticky lg:top-6">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="ml-2 flex h-7 flex-1 items-center truncate rounded-full bg-background px-3.5 text-xs text-muted-foreground">{storeUrl}</span>
        </div>
        <div ref={previewBox} className="max-h-[78vh] overflow-y-auto">
          <div inert style={{ ...storeStyle({ theme, customColor: validColor ? customColor : null, font, photoShape }), width: PREVIEW_WIDTH, zoom }} className="bg-background pb-10 text-foreground">
            <AnnouncementBar text={content.announcement} />
            <StoreProfile store={previewStore} content={content} fontClass={fontClass} whatsappUrl="#" productCount={products.length} />
            <div className="h-6" />
            <StorefrontSections
              store={previewStore}
              content={content}
              fontClass={fontClass}
              photoShape={PHOTO_SHAPES[photoShape].photo}
              whatsappUrl={whatsappLink(store.whatsapp, "") ?? "#"}
              products={products.slice(0, PREVIEW_PRODUCTS)}
              summary={products}
              category={null}
              interactive={false}
            />
            <div className="mx-auto mt-10 max-w-[1240px] px-6 text-sm"><SocialLinks store={previewStore} /></div>
          </div>
        </div>
      </section>
    </form>
  );
}
