import type { CSSProperties } from "react";

export type ThemeId = "purple" | "blue" | "neutral" | "navy" | "red" | "green" | "pink" | "lilac" | "peach" | "sage";
export type FontId = "sporty" | "modern" | "elegant" | "romantic";
export type PhotoShapeId = "square" | "soft" | "arch";

export type Palette = { deep: string; petal: string; soft: string; blush: string; ink: string; muted: string };

export const DEFAULT_PALETTE: Palette = { deep: "#7C3AED", petal: "#E7E3F1", soft: "#F3F0FA", blush: "#F8F7FC", ink: "#1E1B2E", muted: "#635E73" };

export const THEMES: Record<ThemeId, { label: string; colors: Palette }> = {
  purple:  { label: "Roxo",     colors: DEFAULT_PALETTE },
  blue:    { label: "Azul",     colors: { deep: "#2563EB", petal: "#E2E8F0", soft: "#EEF2F7", blush: "#F5F7FA", ink: "#0F172A", muted: "#5B6474" } },
  neutral: { label: "Preto",    colors: { deep: "#111111", petal: "#E3E3E3", soft: "#F1F1F1", blush: "#F6F6F6", ink: "#111111", muted: "#5F5F5F" } },
  navy:    { label: "Marinho",  colors: { deep: "#1A3A8F", petal: "#D3DCF2", soft: "#E8EDF9", blush: "#F6F8FC", ink: "#0E1A38", muted: "#4A5675" } },
  red:     { label: "Vermelho", colors: { deep: "#C1121F", petal: "#F4CFCF", soft: "#FBE7E7", blush: "#FDF7F7", ink: "#2B0A0C", muted: "#6E3E40" } },
  green:   { label: "Verde",    colors: { deep: "#0B6B3A", petal: "#CDE8D7", soft: "#E6F4EB", blush: "#F6FBF8", ink: "#0B2416", muted: "#3D5A48" } },
  pink:    { label: "Rosa",     colors: { deep: "#A3195B", petal: "#F9C9DA", soft: "#FCE1EB", blush: "#FFF6F9", ink: "#3B0F26", muted: "#7A3B58" } },
  lilac:   { label: "Lilás",    colors: { deep: "#6B3FA0", petal: "#DCCBF3", soft: "#EEE5FA", blush: "#FAF7FE", ink: "#2A1640", muted: "#5A4775" } },
  peach:   { label: "Pêssego",  colors: { deep: "#A63F22", petal: "#F9CDB9", soft: "#FDE6DC", blush: "#FFF8F4", ink: "#3D1A10", muted: "#7A4232" } },
  sage:    { label: "Sálvia",   colors: { deep: "#3F6B52", petal: "#C6DDCD", soft: "#E3F0E7", blush: "#F7FBF8", ink: "#16291E", muted: "#3F5A49" } },
};

export const FONTS: Record<FontId, { label: string; className: string; uppercaseButtons: boolean }> = {
  sporty:   { label: "Esportiva", className: "font-sporty font-extrabold uppercase not-italic tracking-tight [font-stretch:80%]", uppercaseButtons: true },
  modern:   { label: "Moderna",   className: "font-sans font-bold not-italic tracking-tight", uppercaseButtons: false },
  elegant:  { label: "Elegante",  className: "font-elegant italic", uppercaseButtons: false },
  romantic: { label: "Romântica", className: "font-romantic italic font-semibold", uppercaseButtons: false },
};

export const PHOTO_SHAPES: Record<PhotoShapeId, { label: string; photo: string; thumb: string; radius: string }> = {
  square: { label: "Reto",  photo: "rounded-sm",                      thumb: "rounded-sm",                  radius: "0.25rem" },
  soft:   { label: "Suave", photo: "rounded-3xl",                     thumb: "rounded-lg",                  radius: "0.875rem" },
  arch:   { label: "Arco",  photo: "rounded-t-[999px] rounded-b-3xl", thumb: "rounded-t-full rounded-b-md", radius: "1.25rem" },
};

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return "#" + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrastWithWhite(hex: string) {
  return 1.05 / (luminance(hex) + 0.05);
}

const MIN_WHITE_TEXT_CONTRAST = 4.6;

export function paletteFromColor(hex: string): Palette {
  const [h, s0, l0] = hexToHsl(hex);
  const s = Math.max(s0, 25);
  let l = Math.min(l0, 60);
  let deep = hslToHex(h, s, l);
  while (contrastWithWhite(deep) < MIN_WHITE_TEXT_CONTRAST && l > 10) {
    l -= 2;
    deep = hslToHex(h, s, l);
  }
  return {
    deep,
    petal: hslToHex(h, Math.min(s, 70), 86),
    soft: hslToHex(h, Math.min(s, 70), 93),
    blush: hslToHex(h, Math.min(s, 60), 98),
    ink: hslToHex(h, Math.min(s, 60), 14),
    muted: hslToHex(h, Math.min(s, 35), 34),
  };
}

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function storePalette(theme: string | null | undefined, customColor?: string | null): Palette {
  if (customColor && HEX_COLOR.test(customColor)) return paletteFromColor(customColor);
  return (THEMES[theme as ThemeId] ?? THEMES.purple).colors;
}

export function themeStyle(theme: string | null | undefined, customColor?: string | null): CSSProperties {
  const c = storePalette(theme, customColor);
  return {
    "--deep": c.deep,
    "--petal": c.petal,
    "--soft": c.soft,
    "--blush": c.blush,
    "--ink": c.ink,
    "--muted-foreground": c.muted,
    "--background": c.blush,
    "--foreground": c.ink,
    "--card-foreground": c.ink,
    "--popover-foreground": c.ink,
    "--primary": c.deep,
    "--secondary": c.soft,
    "--secondary-foreground": c.ink,
    "--muted": c.soft,
    "--accent": c.soft,
    "--accent-foreground": c.ink,
    "--border": c.petal,
    "--input": c.petal,
    "--ring": c.deep,
  } as CSSProperties;
}

export function storeStyle(store: { theme?: string | null; customColor?: string | null; font?: string | null; photoShape?: string | null }): CSSProperties {
  return {
    ...themeStyle(store.theme, store.customColor),
    "--radius": photoShapeOf(store.photoShape).radius,
    "--button-case": (FONTS[store.font as FontId] ?? FONTS.modern).uppercaseButtons ? "uppercase" : "none",
  } as CSSProperties;
}

export function fontClassOf(font: string | null | undefined) {
  return (FONTS[font as FontId] ?? FONTS.modern).className;
}

export function photoShapeOf(shape: string | null | undefined) {
  return PHOTO_SHAPES[shape as PhotoShapeId] ?? PHOTO_SHAPES.soft;
}

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const FONT_IDS = Object.keys(FONTS) as FontId[];
export const PHOTO_SHAPE_IDS = Object.keys(PHOTO_SHAPES) as PhotoShapeId[];
