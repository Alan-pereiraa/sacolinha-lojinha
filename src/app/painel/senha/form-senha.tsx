"use client";

import { useActionState } from "react";
import { trocarSenha } from "../actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

export function FormSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, undefined);
  return (
    <form action={acao} className="cartao flex max-w-md flex-col gap-4">
      {estado?.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      <div className="flex flex-col gap-2">
        <Label htmlFor="senha">Senha nova</Label>
        <Input id="senha" name="senha" type="password" minLength={8} required autoComplete="new-password"  />
      </div>
      <Button disabled={enviando}>{enviando ? "Salvando…" : "Salvar senha"}</Button>
    </form>
  );
}
