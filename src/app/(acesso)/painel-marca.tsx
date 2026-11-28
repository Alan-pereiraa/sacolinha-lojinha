import Link from "next/link";
import { LogoSacolinha } from "@/components/logo-sacolinha";
import { LinhasRelevo } from "@/components/linhas-relevo";

/**
 * Tela de acesso (entrar / esqueci a senha / confirmação):
 * topo roxo com linhas de relevo, curva em onda e o formulário embaixo, no branco.
 * No celular ocupa a tela toda; no computador vira um cartão centralizado.
 */
export function TelaAcesso({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-card sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top,var(--soft),var(--background)_70%)] sm:px-4 sm:py-10">
      <div className="flex min-h-screen w-full flex-col overflow-hidden bg-card sm:min-h-0 sm:max-w-[440px] sm:rounded-[32px] sm:shadow-[0_30px_80px_-30px_rgba(76,29,149,0.45)] sm:ring-1 sm:ring-foreground/5">
        <header className="relative h-[250px] shrink-0 sm:h-[230px]">
          {/* fundo do topo um pouco maior que o cabeçalho, para a onda cobrir a emenda sem deixar linha */}
          <div className="absolute inset-x-0 top-0 -bottom-2 overflow-hidden bg-gradient-to-br from-[#8B5CF6] via-primary to-[#5B21B6]">
            <LinhasRelevo className="absolute inset-0 h-full w-full" />
          </div>
          <Link href="/" aria-label="Sacolinha, página inicial" className="relative inline-block px-7 pt-9 sm:px-9">
            <LogoSacolinha variante="branca" tamanho={26} />
          </Link>
          {/* curva que separa o topo do formulário */}
          <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 -bottom-3 h-[100px] w-[calc(100%+2px)] -translate-x-px">
            <path d="M0 58 C 70 18, 150 20, 215 52 S 340 96, 400 34 L 400 100 L 0 100 Z" className="fill-card" />
          </svg>
        </header>
        <main className="relative flex flex-1 justify-center px-7 pt-1 pb-10 sm:px-9">{children}</main>
      </div>
    </div>
  );
}
