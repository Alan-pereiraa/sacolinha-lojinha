export const BRAND_PURPLE = "#7C3AED";

export function BrandSymbol({ size = 32, bagColor = BRAND_PURPLE, smileColor = "#FFFFFF" }: { size?: number; bagColor?: string; smileColor?: string }) {
  const thick = size < 24;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <path d="M22 22v-4a10 10 0 0 1 20 0v4" fill="none" stroke={bagColor} strokeWidth={thick ? 6 : 5} strokeLinecap="round" />
      <path d="M11 22h42l-3 30a7 7 0 0 1-7 6H21a7 7 0 0 1-7-6z" fill={bagColor} />
      <path d="M24 37q8 8 16 0" fill="none" stroke={smileColor} strokeWidth={thick ? 6 : 4.5} strokeLinecap="round" />
    </svg>
  );
}

type LogoProps = { variant?: "color" | "white"; size?: number; symbolOnly?: boolean; className?: string };

export function Logo({ variant = "color", size = 30, symbolOnly = false, className = "" }: LogoProps) {
  const white = variant === "white";
  return (
    <span className={`inline-flex items-center gap-[0.25em] font-sans leading-none ${className}`} style={{ fontSize: size }}>
      <BrandSymbol size={Math.round(size * 1.3)} bagColor={white ? "#FFFFFF" : BRAND_PURPLE} smileColor={white ? BRAND_PURPLE : "#FFFFFF"} />
      {symbolOnly ? (
        <span className="sr-only">Sacolinha</span>
      ) : (
        <span className={`font-bold tracking-[-0.045em] ${white ? "text-white" : "text-[#1E1B2E]"}`}>
          sacol<span style={{ color: white ? "#DDD6FE" : BRAND_PURPLE }}>inha</span>
        </span>
      )}
    </span>
  );
}
