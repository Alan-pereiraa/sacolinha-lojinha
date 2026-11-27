"use client";

import Link from "next/link";
import { useActionState } from "react";
import { esqueciSenha } from "../actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

export function FormEsqueci() {
  const [estado, acao, enviando] = useActionState(esqueciSenha, undefined);
  return (
    <form action={acao} className="flex w-full max-w-md flex-col gap-5">
      <h1 className="titulo text-[28px] leading-tight text-balance sm:text-[30px]">Nova senha</h1>
      {estado?.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado?.ok ? (
        <Aviso tipo="ok">{estado.ok}</Aviso>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required  autoComplete="email" />
          </div>
          <Button disabled={enviando} className="h-14 text-base">
            {enviando ? "Enviando…" : "Enviar link"}
          </Button>
        </>
      )}
      <Link href="/login" className="text-center font-bold text-primary">Voltar para entrar</Link>
    </form>
  );
}
