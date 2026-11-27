/** Tamanho guardado quando o produto não tem tamanho (semijoia, perfume, bolsa…). Não aparece para ninguém. */
export const TAMANHO_UNICO = "Único";

const sem = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toUpperCase();
const UNICOS = new Set(["", "U", "UN", "UNICO", "TU", "TAMANHO UNICO", "UNICA"]);

/** O tamanho é "Único" (ou equivalente): o produto não tem grade. */
export function ehUnico(tamanho: string | null | undefined) {
  return UNICOS.has(sem(tamanho ?? ""));
}

/** O produto tem tamanhos de verdade (algum diferente de "Único"). */
export function temTamanhos(variantes: { tamanho: string }[] | null | undefined) {
  return (variantes ?? []).some((v) => !ehUnico(v.tamanho));
}

/** "Camiseta Brasil (G)" ou só "Anel Solitário" quando não há tamanho. */
export function comTamanho(nome: string, tamanho: string | null | undefined) {
  return ehUnico(tamanho) ? nome : `${nome} (${tamanho})`;
}

/** Ordena tamanhos: PP, P, M, G, GG, XG… e números. */
export function ordenarTamanhos<T extends { tamanho: string }>(lista: T[]) {
  const ordem = ["PP", "P", "M", "G", "GG", "XG", "XGG", "EG", "EGG", "G1", "G2", "G3", "U", "ÚNICO"];
  return [...lista].sort((a, b) => {
    const ia = ordem.indexOf(a.tamanho.toUpperCase());
    const ib = ordem.indexOf(b.tamanho.toUpperCase());
    if (ia >= 0 && ib >= 0) return ia - ib;
    return a.tamanho.localeCompare(b.tamanho, "pt-BR", { numeric: true });
  });
}

const faixa = (de: number, ate: number, passo = 1) =>
  Array.from({ length: Math.floor((ate - de) / passo) + 1 }, (_, i) => String(de + i * passo));

/** Grades prontas: um toque cria todos os tamanhos. */
export const GRADES: { nome: string; tamanhos: string[] }[] = [
  { nome: "P ao GG", tamanhos: ["P", "M", "G", "GG"] },
  { nome: "PP ao XG", tamanhos: ["PP", "P", "M", "G", "GG", "XG"] },
  { nome: "36 ao 46", tamanhos: faixa(36, 46, 2) },
  { nome: "Infantil 2 ao 16", tamanhos: faixa(2, 16, 2) },
  { nome: "Calçados 34 ao 44", tamanhos: faixa(34, 44) },
  { nome: "Aro 12 ao 22", tamanhos: faixa(12, 22) },
];
