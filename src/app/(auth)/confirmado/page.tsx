import type { Metadata } from "next";
import Link from "next/link";
import { AuthScreen } from "../auth-screen";
import { CheckIcon } from "@/components/icons";
import { ResendConfirmationForm } from "./resend-confirmation-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Confirmação de e-mail" };

const OUTCOMES = {
  ok: {
    title: "E-mail confirmado!",
    text: "Tudo certo, sua conta está ativa e sua loja já está criada. Agora é só cadastrar os produtos e compartilhar o link da vitrine.",
    action: { href: "/painel", label: "Ir para o meu painel" },
    success: true,
  },
  entrar: {
    title: "E-mail confirmado!",
    text: "Sua conta está ativa. Como o link foi aberto em outro aparelho ou navegador, entre com seu e-mail e senha para continuar.",
    action: { href: "/login", label: "Entrar na minha conta" },
    success: true,
  },
  expirado: {
    title: "Esse link expirou",
    text: "O link de confirmação vale por pouco tempo e só pode ser usado uma vez. Se você já confirmou, é só entrar. Se não, peça um link novo.",
    action: { href: "/login", label: "Entrar na minha conta" },
    success: false,
  },
  "senha-expirada": {
    title: "Esse link expirou",
    text: "O link para criar uma senha nova vale por pouco tempo e só pode ser usado uma vez. Peça outro e use o mais recente.",
    action: { href: "/esqueci", label: "Pedir um link novo" },
    success: false,
  },
  "senha-outro-aparelho": {
    title: "Abra no mesmo aparelho",
    text: "Por segurança, o link para criar uma senha nova precisa ser aberto no mesmo aparelho e navegador em que você pediu. Peça outro por lá.",
    action: { href: "/esqueci", label: "Pedir um link novo" },
    success: false,
  },
} as const;

export default async function EmailConfirmationPage({ searchParams }: PageProps<"/confirmado">) {
  const { situacao } = await searchParams;
  const key = (typeof situacao === "string" && situacao in OUTCOMES ? situacao : "ok") as keyof typeof OUTCOMES;
  const outcome = OUTCOMES[key];

  return (
    <AuthScreen>
      <div className="flex w-full max-w-md flex-col items-center gap-5 text-center">
        <span aria-hidden="true" className={`flex size-18 items-center justify-center rounded-full ${outcome.success ? "bg-primary text-white" : "bg-muted text-primary"}`}>
          {outcome.success ? <CheckIcon size={34} /> : <span className="text-3xl font-bold">!</span>}
        </span>
        <h1 className="heading text-[28px] leading-tight text-balance sm:text-[30px]">{outcome.title}</h1>
        <p className="text-muted-foreground">{outcome.text}</p>
        <Button asChild className="h-13 w-full text-base">
          <Link href={outcome.action.href}>{outcome.action.label}</Link>
        </Button>
        {key === "expirado" && <ResendConfirmationForm />}
      </div>
    </AuthScreen>
  );
}
