export type SegmentId = "lingerie" | "clothing" | "shoes" | "jewelry" | "accessories" | "cosmetics" | "assorted";

export const SEGMENTS: Record<SegmentId, { label: string; example: string; hasSizes: boolean; categories: string[] }> = {
  clothing: {
    label: "Roupas",
    example: "moda, camisetas de time, fitness",
    hasSizes: true,
    categories: ["Camisetas", "Camisas de time", "Blusas", "Calças", "Shorts e bermudas", "Vestidos", "Moletons e jaquetas", "Outros"],
  },
  shoes: {
    label: "Calçados",
    example: "tênis, sandálias, chinelos",
    hasSizes: true,
    categories: ["Tênis", "Sandálias", "Chinelos", "Botas", "Sapatos", "Outros"],
  },
  lingerie: {
    label: "Lingerie e pijamas",
    example: "conjuntos, sutiãs, camisolas",
    hasSizes: true,
    categories: ["Conjuntos", "Sutiãs", "Calcinhas", "Bodies", "Camisolas", "Pijamas", "Outros"],
  },
  jewelry: {
    label: "Semijoias e bijuterias",
    example: "anéis, brincos, colares",
    hasSizes: false,
    categories: ["Anéis", "Brincos", "Colares", "Pulseiras", "Tornozeleiras", "Conjuntos", "Outros"],
  },
  accessories: {
    label: "Acessórios",
    example: "bolsas, relógios, óculos, bonés",
    hasSizes: false,
    categories: ["Bolsas", "Relógios", "Óculos", "Bonés", "Carteiras", "Outros"],
  },
  cosmetics: {
    label: "Cosméticos e perfumes",
    example: "perfumes, maquiagem, cuidados",
    hasSizes: false,
    categories: ["Perfumes", "Maquiagem", "Pele", "Cabelos", "Corpo e banho", "Outros"],
  },
  assorted: {
    label: "Produtos variados",
    example: "um pouco de tudo",
    hasSizes: false,
    categories: ["Moda", "Acessórios", "Beleza", "Casa", "Eletrônicos", "Outros"],
  },
};

export const SEGMENT_IDS = Object.keys(SEGMENTS) as SegmentId[];

export const MAX_CATEGORIES = 30;
const OTHER_CATEGORY = "outros";

export function storeSegment(store: { segment?: string | null }): SegmentId {
  return SEGMENTS[store.segment as SegmentId] ? (store.segment as SegmentId) : "assorted";
}

export function storeCategories(store: { segment?: string | null; categories?: string[] | null }) {
  const own = (store.categories ?? []).map((c) => c.trim()).filter(Boolean);
  return own.length ? own : SEGMENTS[storeSegment(store)].categories;
}

export function mergeCategories(current: string[], added: string[]) {
  const missing = [...new Set(added.map((c) => c.trim()).filter(Boolean))].filter(
    (c) => !current.some((existing) => existing.toLowerCase() === c.toLowerCase()),
  );
  if (missing.length === 0) return null;
  const otherIndex = current.findIndex((c) => c.toLowerCase() === OTHER_CATEGORY);
  const merged = otherIndex >= 0 ? [...current.slice(0, otherIndex), ...missing, ...current.slice(otherIndex)] : [...current, ...missing];
  return merged.slice(0, MAX_CATEGORIES);
}

const LEGACY_CATEGORY_LABELS: Record<string, string> = {
  conjuntos: "Conjuntos",
  sutias: "Sutiãs",
  calcinhas: "Calcinhas",
  bodies: "Bodies",
  camisolas: "Camisolas",
  outros: "Outros",
};

export function categoryLabel(category: string | null | undefined) {
  const c = (category ?? "").trim();
  return LEGACY_CATEGORY_LABELS[c] ?? (c || "Outros");
}
