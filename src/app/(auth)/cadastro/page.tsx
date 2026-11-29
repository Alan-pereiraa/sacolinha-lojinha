import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ReliefLines } from "@/components/relief-lines";
import { SignUpWizard } from "./sign-up-wizard";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="relative flex flex-[1_1_380px] flex-col gap-10 overflow-hidden bg-gradient-to-br from-[#8B5CF6] via-primary to-[#5B21B6] p-8 text-white sm:p-12">
        <ReliefLines className="pointer-events-none absolute inset-0 h-full w-full" opacity={0.14} />
        <Link href="/login" aria-label="Sacolinha, entrar" className="relative self-start"><Logo variant="white" size={28} /></Link>
        <div className="relative flex flex-col gap-3">
          <h1 className="heading text-4xl leading-[1.05] sm:text-5xl">Sua loja no ar em 3 passos</h1>
          <p className="text-white/70">Leva uns 3 minutos. Dá para mudar tudo depois.</p>
        </div>
      </aside>
      <section className="flex min-w-0 flex-[999_1_560px] items-center justify-center px-6 py-12">
        <SignUpWizard />
      </section>
    </div>
  );
}
