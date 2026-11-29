export const ONE_SIZE = "Único";

const normalize = (size: string) => size.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toUpperCase();
const ONE_SIZE_ALIASES = new Set(["", "U", "UN", "UNICO", "TU", "TAMANHO UNICO", "UNICA"]);

export function isOneSize(size: string | null | undefined) {
  return ONE_SIZE_ALIASES.has(normalize(size ?? ""));
}

export function hasSizes(variants: { size: string }[] | null | undefined) {
  return (variants ?? []).some((v) => !isOneSize(v.size));
}

export function withSize(name: string, size: string | null | undefined) {
  return isOneSize(size) ? name : `${name} (${size})`;
}

const SIZE_ORDER = ["PP", "P", "M", "G", "GG", "XG", "XGG", "EG", "EGG", "G1", "G2", "G3", "U", "ÚNICO"];

export function sortBySize<T extends { size: string }>(list: T[]) {
  return [...list].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.size.toUpperCase());
    const ib = SIZE_ORDER.indexOf(b.size.toUpperCase());
    if (ia >= 0 && ib >= 0) return ia - ib;
    return a.size.localeCompare(b.size, "pt-BR", { numeric: true });
  });
}

const range = (from: number, to: number, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => String(from + i * step));

export const SIZE_GRIDS: { label: string; sizes: string[] }[] = [
  { label: "P ao GG", sizes: ["P", "M", "G", "GG"] },
  { label: "PP ao XG", sizes: ["PP", "P", "M", "G", "GG", "XG"] },
  { label: "36 ao 46", sizes: range(36, 46, 2) },
  { label: "Infantil 2 ao 16", sizes: range(2, 16, 2) },
  { label: "Calçados 34 ao 44", sizes: range(34, 44) },
  { label: "Aro 12 ao 22", sizes: range(12, 22) },
];
