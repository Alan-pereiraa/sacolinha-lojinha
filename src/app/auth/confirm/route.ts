import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { exchangeCodeForSession, verifyEmailToken } from "@/lib/data/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = searchParams.get("next") ?? "";
  const isPasswordReset = next.startsWith("/painel/senha") || searchParams.get("type") === "recovery";
  const url = request.nextUrl.clone();
  url.search = "";

  const goTo = (path: string, params: Record<string, string> = {}) => {
    url.pathname = path;
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    return NextResponse.redirect(url);
  };

  if (searchParams.get("error") || searchParams.get("error_code")) {
    return goTo("/confirmado", { situacao: isPasswordReset ? "senha-expirada" : "expirado" });
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type) {
    const { error } = await verifyEmailToken(type, tokenHash);
    if (error) return goTo("/confirmado", { situacao: type === "recovery" ? "senha-expirada" : "expirado" });
    return type === "recovery" ? goTo("/painel/senha") : goTo("/confirmado", { situacao: "ok" });
  }

  if (code) {
    const { error } = await exchangeCodeForSession(code);
    if (!error) return isPasswordReset ? goTo("/painel/senha") : goTo("/confirmado", { situacao: "ok" });
    return isPasswordReset ? goTo("/confirmado", { situacao: "senha-outro-aparelho" }) : goTo("/confirmado", { situacao: "entrar" });
  }

  return goTo("/confirmado", { situacao: "expirado" });
}
