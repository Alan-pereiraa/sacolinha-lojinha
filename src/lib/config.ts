function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, "");
const anonKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const forceDemo = clean(process.env.NEXT_PUBLIC_DEMO) === "1";

function isValidUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}

const isValidKey = /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(anonKey) || /^sb_publishable_[\w-]+$/.test(anonKey);

export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

export const IS_DEMO = !url || forceDemo;

export const CONFIG_PROBLEMS: string[] = IS_DEMO
  ? []
  : [
      ...(isValidUrl(url) ? [] : ["NEXT_PUBLIC_SUPABASE_URL não é um endereço válido (deve começar com https://)."]),
      ...(!anonKey
        ? ["NEXT_PUBLIC_SUPABASE_ANON_KEY está vazia ou não foi configurada."]
        : isValidKey
          ? []
          : ["NEXT_PUBLIC_SUPABASE_ANON_KEY não parece a chave anon/publishable do Supabase (confira se colou inteira)."]),
    ];

export const CONFIG_OK = !IS_DEMO && CONFIG_PROBLEMS.length === 0;

export function siteUrlFromEnv() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? null;
}
