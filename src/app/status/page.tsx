import type { Metadata } from "next";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { CONFIG_OK, CONFIG_PROBLEMS, IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { checkDatabaseConnection } from "@/lib/data/stores";
import { isWhatsappConfigured, isWhatsappSimulated } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Diagnóstico", robots: { index: false } };

async function testDatabase(): Promise<{ ok: boolean; detail: string }> {
  if (!CONFIG_OK) return { ok: false, detail: "não testado (configuração incompleta)" };
  try {
    const { error } = await checkDatabaseConnection();
    if (!error) return { ok: true, detail: "conectado e com o banco da Sacolinha instalado" };
    if (/Invalid API key|JWT/i.test(error)) return { ok: false, detail: "o Supabase recusou a chave anon (confira se é do mesmo projeto da URL)" };
    if (/is_slug_available|schema cache|does not exist/i.test(error)) return { ok: false, detail: "conectou, mas a migração do banco não foi aplicada neste projeto" };
    return { ok: false, detail: `erro do Supabase: ${error}` };
  } catch (e) {
    return { ok: false, detail: `não foi possível conectar: ${(e as Error).message}` };
  }
}

function supabaseHost() {
  if (!SUPABASE_URL) return "não configurada";
  return new URL(SUPABASE_URL.startsWith("http") ? SUPABASE_URL : "https://invalida").hostname;
}

export default async function StatusPage() {
  await connection();
  const database = await testDatabase();
  const checks: [label: string, ok: boolean, detail: string][] = [
    ["Modo", !IS_DEMO, IS_DEMO ? "demonstração (sem Supabase)" : "produção"],
    ["NEXT_PUBLIC_SUPABASE_URL", Boolean(SUPABASE_URL) && !CONFIG_PROBLEMS.some((p) => p.includes("_URL")), supabaseHost()],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", Boolean(SUPABASE_ANON_KEY) && !CONFIG_PROBLEMS.some((p) => p.includes("ANON_KEY")), SUPABASE_ANON_KEY ? `configurada (${SUPABASE_ANON_KEY.length} caracteres)` : "não configurada"],
    ["NEXT_PUBLIC_SITE_URL", Boolean(process.env.NEXT_PUBLIC_SITE_URL), process.env.NEXT_PUBLIC_SITE_URL?.trim() || "não configurada (opcional)"],
    ["Conexão com o banco", database.ok, database.detail],
    ["WhatsApp (Evolution API)", isWhatsappConfigured, isWhatsappSimulated ? "simulado (demonstração)" : isWhatsappConfigured ? "configurada" : "não configurada (opcional)"],
    ["CRON_SECRET (cobrança automática)", Boolean(process.env.CRON_SECRET?.trim()), process.env.CRON_SECRET?.trim() ? "configurada" : "não configurada (lembretes automáticos desligados)"],
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-12">
      <Logo size={30} />
      <h1 className="heading text-4xl">Diagnóstico</h1>
      {CONFIG_PROBLEMS.length > 0 && (
        <ul className="list-disc rounded-md bg-[#FFF1D6] py-3 pr-4 pl-9 text-sm text-[#5C3A00]">
          {CONFIG_PROBLEMS.map((problem) => <li key={problem}>{problem}</li>)}
        </ul>
      )}
      <ul className="panel flex flex-col">
        {checks.map(([label, ok, detail]) => (
          <li key={label} className="flex items-start gap-3 border-t border-border py-3 first:border-0">
            <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${ok ? "bg-green-700" : "bg-[#B45309]"}`}>
              {ok ? "✓" : "!"}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-mono text-sm font-semibold break-all">{label}</span>
              <span className="text-sm break-all text-muted-foreground">{detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Esta página nunca mostra o valor das chaves.</p>
    </main>
  );
}
