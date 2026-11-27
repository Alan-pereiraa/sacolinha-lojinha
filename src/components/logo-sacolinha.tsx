/**
 * Marca da Sacolinha: sacola de compras com alça + nome em DM Sans Extra Bold.
 * "cor" para fundos claros; "branca" para fundos na cor principal.
 */
type Props = { variante?: "cor" | "branca"; tamanho?: number; soSimbolo?: boolean; className?: string };

export function SimboloSacolinha({ tamanho = 32, sacola, faixa }: { tamanho?: number; sacola: string; faixa: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 120 120" aria-hidden="true" className="shrink-0">
      <path
        d="M43 52 V36 a17 17 0 0 1 34 0 V52"
        fill="none"
        stroke={sacola}
        strokeWidth={tamanho < 24 ? 11 : 8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M22 47 H98 L93 104 Q92 110 86 110 H34 Q28 110 27 104 Z" fill={sacola} />
      <path d="M22 47 H98 L97 58 H23 Z" fill={faixa} />
    </svg>
  );
}

export function LogoSacolinha({ variante = "cor", tamanho = 30, soSimbolo = false, className = "" }: Props) {
  const branca = variante === "branca";
  return (
    <span className={`inline-flex items-center gap-[0.22em] font-sans leading-none ${className}`} style={{ fontSize: tamanho }}>
      <SimboloSacolinha tamanho={Math.round(tamanho * 1.15)} sacola={branca ? "#fff" : "var(--deep)"} faixa="var(--petal)" />
      {soSimbolo ? (
        <span className="sr-only">Sacolinha</span>
      ) : (
        <span className={`font-extrabold tracking-[-0.05em] ${branca ? "text-white" : "text-ink"}`}>
          sacol<span className={branca ? "text-petal" : "text-deep"}>inha</span>
        </span>
      )}
    </span>
  );
}
