const stroke = { fill: "none", stroke: "var(--deep)", strokeLinejoin: "round", strokeLinecap: "round" } as const;
const fill = { fill: "#FFFFFF", fillOpacity: 0.75 };

type Drawing = "shirt" | "ring" | "bottle" | "shoe" | "panties" | "bodysuit" | "nightgown" | "bra" | "tag";

function drawingFor(category: string): Drawing {
  const c = category.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/camis(et|a de time)|blusa|time|moletom|jaqueta|roupa|moda/.test(c)) return "shirt";
  if (/calcinha/.test(c)) return "panties";
  if (/bod(y|ies)/.test(c)) return "bodysuit";
  if (/camisola|pijama/.test(c)) return "nightgown";
  if (/sutia|^conjuntos$/.test(c)) return "bra";
  if (/ane(l|is)|alianc|joia|brinco|colar|pulseira/.test(c)) return "ring";
  if (/perfume|maquia|cosmet|beleza|pele|cabelo|banho/.test(c)) return "bottle";
  if (/tenis|sandalia|chinelo|bota|sapato|calcado/.test(c)) return "shoe";
  return "tag";
}

export function ProductIllustration({ category, size = 120 }: { category: string; size?: number }) {
  const strokeWidth = size > 80 ? 1.2 : 2;
  const drawing = drawingFor(category);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" {...stroke} strokeWidth={strokeWidth}>
      {drawing === "shirt" ? (
        <path d="M24 10 C26 14 38 14 40 10 L54 18 L49 28 L44 25 L44 54 L20 54 L20 25 L15 28 L10 18 Z" {...fill} />
      ) : drawing === "ring" ? (
        <>
          <circle cx="32" cy="38" r="14" {...fill} />
          <circle cx="32" cy="38" r="9" />
          <path d="M26 20 L32 12 L38 20 L32 24 Z" {...fill} />
        </>
      ) : drawing === "bottle" ? (
        <>
          <path d="M18 26 L46 26 L46 54 L18 54 Z" {...fill} />
          <path d="M26 26 L26 18 L38 18 L38 26 M24 18 L24 12 L40 12 L40 18" {...fill} />
        </>
      ) : drawing === "shoe" ? (
        <path d="M8 44 L8 30 L20 28 C24 34 30 36 36 36 L50 38 C56 39 58 42 58 46 L58 50 L8 50 Z" {...fill} />
      ) : drawing === "panties" ? (
        <path d="M10 20 L54 20 L52 26 C44 30 38 38 36 48 L28 48 C26 38 20 30 12 26 Z" {...fill} />
      ) : drawing === "bodysuit" ? (
        <path d="M22 8 L25 8 C26 16 38 16 39 8 L42 8 L44 30 L48 42 C40 43 36 47 34 54 L30 54 C28 47 24 43 16 42 L20 30 Z" {...fill} />
      ) : drawing === "nightgown" ? (
        <>
          <path d="M24 6 L26 6 L28 18 L36 18 L38 6 L40 6 L42 22 L50 56 L14 56 L22 22 Z" {...fill} />
          <path d="M22 22 C28 27 36 27 42 22" />
        </>
      ) : drawing === "bra" ? (
        <>
          <path d="M16 32 L20 12 M48 32 L44 12" />
          <path d="M12 38 C12 28 20 24 31 32 L33 32 C44 24 52 28 52 38 Z" {...fill} />
          <path d="M10 38 L54 38 L54 44 L10 44 Z" {...fill} />
        </>
      ) : (
        <>
          <path d="M14 30 L30 14 L50 14 L50 34 L34 50 Z" {...fill} />
          <circle cx="42" cy="22" r="3" />
        </>
      )}
    </svg>
  );
}

export function ProductPhoto({
  photo,
  category,
  alt,
  className = "",
  illustrationSize = 120,
  background = "bg-muted",
}: {
  photo?: string | null;
  category: string;
  alt: string;
  className?: string;
  illustrationSize?: number;
  background?: string;
}) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${background} ${className}`}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <ProductIllustration category={category} size={illustrationSize} />
      )}
    </div>
  );
}
