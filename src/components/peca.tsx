/* Ilustrações de traço usadas quando o produto ainda não tem foto. */

const traco = { fill: "none", stroke: "var(--deep)", strokeLinejoin: "round", strokeLinecap: "round" } as const;
const corpo = { fill: "#FFFFFF", fillOpacity: 0.75 };

type Desenho = "camiseta" | "anel" | "frasco" | "calcado" | "calcinha" | "body" | "camisola" | "sutia" | "etiqueta";

/** Escolhe o desenho pelo nome da categoria (qualquer categoria cai na etiqueta de preço). */
function desenhoDa(categoria: string): Desenho {
  const c = categoria.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/camis(et|a de time)|blusa|time|moletom|jaqueta|roupa|moda/.test(c)) return "camiseta";
  if (/calcinha/.test(c)) return "calcinha";
  if (/bod(y|ies)/.test(c)) return "body";
  if (/camisola|pijama/.test(c)) return "camisola";
  if (/sutia|^conjuntos$/.test(c)) return "sutia";
  if (/ane(l|is)|alianc|joia|brinco|colar|pulseira/.test(c)) return "anel";
  if (/perfume|maquia|cosmet|beleza|pele|cabelo|banho/.test(c)) return "frasco";
  if (/tenis|sandalia|chinelo|bota|sapato|calcado/.test(c)) return "calcado";
  return "etiqueta";
}

export function IlustracaoPeca({ categoria, tamanho = 120 }: { categoria: string; tamanho?: number }) {
  const sw = tamanho > 80 ? 1.2 : 2;
  const d = desenhoDa(categoria);
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" {...traco} strokeWidth={sw}>
      {d === "camiseta" ? (
        <path d="M24 10 C26 14 38 14 40 10 L54 18 L49 28 L44 25 L44 54 L20 54 L20 25 L15 28 L10 18 Z" {...corpo} />
      ) : d === "anel" ? (
        <>
          <circle cx="32" cy="38" r="14" {...corpo} />
          <circle cx="32" cy="38" r="9" />
          <path d="M26 20 L32 12 L38 20 L32 24 Z" {...corpo} />
        </>
      ) : d === "frasco" ? (
        <>
          <path d="M18 26 L46 26 L46 54 L18 54 Z" {...corpo} />
          <path d="M26 26 L26 18 L38 18 L38 26 M24 18 L24 12 L40 12 L40 18" {...corpo} />
        </>
      ) : d === "calcado" ? (
        <path d="M8 44 L8 30 L20 28 C24 34 30 36 36 36 L50 38 C56 39 58 42 58 46 L58 50 L8 50 Z" {...corpo} />
      ) : d === "calcinha" ? (
        <path d="M10 20 L54 20 L52 26 C44 30 38 38 36 48 L28 48 C26 38 20 30 12 26 Z" {...corpo} />
      ) : d === "body" ? (
        <path d="M22 8 L25 8 C26 16 38 16 39 8 L42 8 L44 30 L48 42 C40 43 36 47 34 54 L30 54 C28 47 24 43 16 42 L20 30 Z" {...corpo} />
      ) : d === "camisola" ? (
        <>
          <path d="M24 6 L26 6 L28 18 L36 18 L38 6 L40 6 L42 22 L50 56 L14 56 L22 22 Z" {...corpo} />
          <path d="M22 22 C28 27 36 27 42 22" />
        </>
      ) : d === "sutia" ? (
        <>
          <path d="M16 32 L20 12 M48 32 L44 12" />
          <path d="M12 38 C12 28 20 24 31 32 L33 32 C44 24 52 28 52 38 Z" {...corpo} />
          <path d="M10 38 L54 38 L54 44 L10 44 Z" {...corpo} />
        </>
      ) : (
        <>
          {/* etiqueta de preço: produto genérico */}
          <path d="M14 30 L30 14 L50 14 L50 34 L34 50 Z" {...corpo} />
          <circle cx="42" cy="22" r="3" />
        </>
      )}
    </svg>
  );
}

/** Foto do produto (primeira foto) ou a ilustração da categoria. */
export function FotoPeca({
  foto,
  categoria,
  alt,
  className = "",
  tamanhoIlustracao = 120,
  fundo = "bg-muted",
}: {
  foto?: string | null;
  categoria: string;
  alt: string;
  className?: string;
  tamanhoIlustracao?: number;
  fundo?: string;
}) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${fundo} ${className}`}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt={alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <IlustracaoPeca categoria={categoria} tamanho={tamanhoIlustracao} />
      )}
    </div>
  );
}
