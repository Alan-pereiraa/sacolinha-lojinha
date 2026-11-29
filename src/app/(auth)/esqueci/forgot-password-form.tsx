"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction } from "../actions";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-5">
      <h1 className="heading text-[28px] leading-tight text-balance sm:text-[30px]">Nova senha</h1>
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok ? (
        <Notice kind="success">{state.ok}</Notice>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <Button disabled={pending} className="h-14 text-base">
            {pending ? "Enviando…" : "Enviar link"}
          </Button>
        </>
      )}
      <Link href="/login" className="text-center font-bold text-primary">Voltar para entrar</Link>
    </form>
  );
}
