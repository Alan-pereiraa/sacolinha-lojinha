import type { Metadata } from "next";
import { IS_DEMO } from "@/lib/config";
import { AuthScreen } from "../auth-screen";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const returnTo = typeof params.voltar === "string" ? params.voltar : "";
  const expiredLink = params.erro === "link";

  return (
    <AuthScreen>
      <SignInForm returnTo={returnTo} expiredLink={expiredLink} demo={IS_DEMO} />
    </AuthScreen>
  );
}
