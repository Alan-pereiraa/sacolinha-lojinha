/**
 * Marca da Sacolinha: a "sacola sorridente" + o nome em Geist Bold.
 * A cor da marca é fixa (roxo), para aparecer igual no painel e no rodapé das vitrines,
 * que usam as cores de cada loja.
 *  · "cor": para fundos claros · "branca": para fundos roxos/escuros
 */
export const ROXO_SACOLINHA = "#7C3AED";

type Props = { variante?: "cor" | "branca"; tamanho?: number; soSimbolo?: boolean; className?: string };

/** O símbolo sozinho: sacola com alça e um sorriso. */
export function SimboloSacolinha({
  tamanho = 32,
  sacola = ROXO_SACOLINHA,
  sorriso = "#FFFFFF",
}: {
  tamanho?: number;
  sacola?: string;
  sorriso?: string;
}) {
  // traços um pouco mais grossos quando a marca fica pequena (aba do navegador, rodapé)
  const grosso = tamanho < 24;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <path d="M22 22v-4a10 10 0 0 1 20 0v4" fill="none" stroke={sacola} strokeWidth={grosso ? 6 : 5} strokeLinecap="round" />
      <path d="M11 22h42l-3 30a7 7 0 0 1-7 6H21a7 7 0 0 1-7-6z" fill={sacola} />
      <path d="M24 37q8 8 16 0" fill="none" stroke={sorriso} strokeWidth={grosso ? 6 : 4.5} strokeLinecap="round" />
    </svg>
  );
}

export function LogoSacolinha({ variante = "cor", tamanho = 30, soSimbolo = false, className = "" }: Props) {
  const branca = variante === "branca";
  return (
    <span className={`inline-flex items-center gap-[0.25em] font-sans leading-none ${className}`} style={{ fontSize: tamanho }}>
      <SimboloSacolinha
        tamanho={Math.round(tamanho * 1.3)}
        sacola={branca ? "#FFFFFF" : ROXO_SACOLINHA}
        sorriso={branca ? ROXO_SACOLINHA : "#FFFFFF"}
      />
      {soSimbolo ? (
        <span className="sr-only">Sacolinha</span>
      ) : (
        <span className={`font-bold tracking-[-0.045em] ${branca ? "text-white" : "text-[#1E1B2E]"}`}>
          sacol<span style={{ color: branca ? "#DDD6FE" : ROXO_SACOLINHA }}>inha</span>
        </span>
      )}
    </span>
  );
}
