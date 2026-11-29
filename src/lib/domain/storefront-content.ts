import type { Perk, Section, SectionId, Store } from "@/lib/types";

export const SECTION_INFO: Record<SectionId, { label: string; description: string }> = {
  hero: { label: "Destaque", description: "Faixa de promoção logo abaixo do perfil" },
  perks: { label: "Vantagens", description: "Até 4 motivos para comprar com você" },
  new_arrivals: { label: "Produtos", description: "Sempre logo abaixo do perfil" },
  about: { label: "Sobre mim", description: "Um texto contando quem você é" },
  contact: { label: "Chamar no WhatsApp", description: "Faixa final com o botão de contato" },
};

export const DEFAULT_SECTIONS: Section[] = [
  { id: "new_arrivals", visible: true },
  { id: "hero", visible: true },
  { id: "perks", visible: true },
  { id: "about", visible: false },
  { id: "contact", visible: true },
];

export const MAX_PERKS = 4;

export const DEFAULT_PERKS: Perk[] = [
  { title: "Atendimento no WhatsApp", text: "Tire dúvidas e reserve na hora" },
  { title: "Entrega combinada", text: "Dia e local que ficar bom" },
  { title: "Pague como preferir", text: "Pix, cartão ou no caderninho" },
  { title: "Novidades sempre", text: "Produtos novos a cada sacola" },
];

export const DEFAULT_TEXTS = {
  announcement: "Entrega combinada · Pix, cartão ou no caderninho",
  heroLabel: "Coleção nova",
  heroTitle: "Novidades escolhidas *pra você*",
  heroText: "Escolha seus produtos, me chama no WhatsApp e eu separo pra você. Atendimento rápido e com carinho.",
  heroButton: "Ver a coleção",
  newArrivalsTitle: "Novidades *da sacola*",
  aboutTitle: "Prazer, *eu sou a dona*",
  aboutText: "",
  contactText: "Ficou com alguma dúvida? *Me chama* que eu te ajudo a escolher.",
};

export type StorefrontContent = typeof DEFAULT_TEXTS & { perks: Perk[]; sections: Section[] };

export function storefrontContent(store: Partial<Store>): StorefrontContent {
  const text = (key: keyof typeof DEFAULT_TEXTS) => {
    const value = store[key];
    return typeof value === "string" && value.trim() ? value.trim() : DEFAULT_TEXTS[key];
  };
  const saved = Array.isArray(store.sections) ? store.sections.filter((s) => s && s.id in SECTION_INFO) : [];
  const all = [...saved, ...DEFAULT_SECTIONS.filter((d) => !saved.some((s) => s.id === d.id))];
  const sections: Section[] = [{ id: "new_arrivals", visible: true }, ...all.filter((s) => s.id !== "new_arrivals")];
  const perks = Array.isArray(store.perks)
    ? store.perks.filter((p) => p && p.title?.trim()).slice(0, MAX_PERKS)
    : DEFAULT_PERKS;
  return {
    announcement: typeof store.announcement === "string" ? store.announcement.trim() : DEFAULT_TEXTS.announcement,
    heroLabel: text("heroLabel"),
    heroTitle: text("heroTitle"),
    heroText: text("heroText"),
    heroButton: text("heroButton"),
    newArrivalsTitle: text("newArrivalsTitle"),
    aboutTitle: text("aboutTitle"),
    aboutText: typeof store.aboutText === "string" ? store.aboutText.trim() : "",
    contactText: text("contactText"),
    perks,
    sections,
  };
}

export function titleParts(text: string) {
  return text.split(/(\*[^*]+\*)/g).filter(Boolean).map((part) =>
    part.startsWith("*") && part.endsWith("*") ? { highlight: true, text: part.slice(1, -1) } : { highlight: false, text: part },
  );
}
