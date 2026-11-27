import Link from "next/link";
import { LogoSacolinha } from "@/components/logo-sacolinha";

/** Tela de acesso (entrar / esqueci a senha): fundo preto com a logo e o cartão do formulário. */
export function TelaAcesso({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden bg-primary px-4 py-10">
      <Link href="/" aria-label="Sacolinha, página inicial" className="relative">
        <LogoSacolinha variante="branca" tamanho={34} />
      </Link>
      <main className="relative flex w-full max-w-[440px] justify-center rounded-md bg-card px-6 py-8 sm:px-9 sm:py-10">
        {children}
      </main>
    </div>
  );
}
