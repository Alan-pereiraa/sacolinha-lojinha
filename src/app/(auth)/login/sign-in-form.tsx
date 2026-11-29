"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInAction } from "../actions";
import { ConfigWarning } from "@/components/config-warning";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function SignInForm({ returnTo, expiredLink, demo }: { returnTo: string; expiredLink: boolean; demo?: boolean }) {
  const [state, action, pending] = useActionState(signInAction, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="heading text-[28px] leading-tight text-balance sm:text-[30px]">Que bom te ver de novo</h1>
        <p className="text-muted-foreground">Entre para cuidar da sua loja.</p>
      </div>

      <ConfigWarning />
      {demo && (
        <p className="rounded-md bg-muted px-4 py-3 text-sm text-foreground">
          <strong>Demonstração:</strong> digite qualquer e-mail e senha para entrar no painel de exemplo.
        </p>
      )}
      {expiredLink && !state?.error && <Notice>O link expirou ou já foi usado. Entre com sua senha ou peça um link novo.</Notice>}
      {state?.error && <Notice kind="error">{state.error}</Notice>}

      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@email.com" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="password">Senha</Label>
          <Link href="/esqueci" className="text-sm font-semibold text-primary">Esqueci minha senha</Link>
        </div>
        <div className="flex h-13 items-center rounded-md border border-border bg-card pr-1.5 pl-4 focus-within:border-primary">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className="flex-1 bg-transparent text-[15px] outline-none"
            placeholder="Sua senha"
          />
          <button type="button" onClick={() => setShowPassword((v) => !v)} className="h-10 rounded-xl px-3 text-sm font-semibold text-muted-foreground">
            {showPassword ? "Esconder" : "Mostrar"}
          </button>
        </div>
      </div>

      <Button type="submit" disabled={pending} className="h-14 text-base">
        {pending ? "Entrando…" : "Entrar"}
      </Button>

      <p className="text-center text-muted-foreground">
        Ainda não tem sua loja?{" "}
        <Link href="/cadastro" className="font-bold text-primary">Criar conta grátis</Link>
      </p>
    </form>
  );
}
