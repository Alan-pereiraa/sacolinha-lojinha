import Link from "next/link";
import { getMinhaLoja } from "@/lib/loja";
import { sair } from "../(acesso)/actions";
import { IconeSair } from "@/components/icones";
import { MenuInferior, MenuLateral } from "./navegacao";
import { MODO_DEMO } from "@/lib/demo";
import { LogoSacolinha } from "@/components/logo-sacolinha";

export default async function PainelLayout({ children }: LayoutProps<"/painel">) {
  const { loja } = await getMinhaLoja();

  // O painel tem sempre o visual neutro da Sacolinha; as cores da loja ficam só na vitrine.
  return (
    <div className="flex min-h-screen bg-blush text-ink">
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col gap-6 border-r border-petal bg-white px-4 py-6 lg:flex">
        <Link href="/painel" aria-label="Sacolinha, início do painel" className="px-2">
          <LogoSacolinha tamanho={24} />
        </Link>
        <div className="flex items-center gap-3 rounded-md bg-soft p-3">
          <MarcaLoja nome={loja.nome} logo={loja.logo_url} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-bold">{loja.nome}</span>
            <span className="text-xs text-muted">Painel da loja</span>
          </span>
        </div>
        <MenuLateral />
        <div className="mt-auto flex flex-col gap-2">
          <Link href={`/${loja.slug}`} target="_blank" className="flex flex-col gap-1 rounded-md border border-petal p-3.5 hover:border-ink">
            <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">Sua vitrine</span>
            <span className="truncate text-sm font-bold">sacolinha.app/{loja.slug} ↗</span>
          </Link>
          <form action={sair}>
            <button className="flex h-11 w-full items-center gap-3 rounded-md px-3.5 text-sm font-semibold text-muted hover:bg-soft hover:text-ink">
              <IconeSair /> Sair
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <MarcaLoja nome={loja.nome} logo={loja.logo_url} claro />
            <span className="truncate text-base font-bold">{loja.nome}</span>
          </div>
          <form action={sair}>
            <button aria-label="Sair" className="flex size-11 items-center justify-center rounded-md text-white/80">
              <IconeSair />
            </button>
          </form>
        </header>
        {MODO_DEMO && (
          <p className="bg-[#FFD400] px-5 py-2 text-center text-[13px] font-semibold text-ink">
            Modo demonstração: dados de exemplo. O que você mudar some quando o servidor reiniciar.
          </p>
        )}
        <main className="flex w-full max-w-[1200px] flex-col gap-6 px-4 pt-6 pb-32 sm:px-8 lg:pb-12">{children}</main>
      </div>

      <MenuInferior />
    </div>
  );
}

function MarcaLoja({ nome, logo, claro = false }: { nome: string; logo: string | null; claro?: boolean }) {
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" className="size-10 shrink-0 rounded-md object-cover" />
  ) : (
    <span className={`flex size-10 shrink-0 items-center justify-center rounded-md text-lg font-extrabold ${claro ? "bg-white text-ink" : "bg-ink text-white"}`}>
      {nome.trim()[0]?.toUpperCase() ?? "S"}
    </span>
  );
}
