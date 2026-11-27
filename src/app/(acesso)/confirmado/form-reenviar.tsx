"use client";

import { useActionState } from "react";
import { reenviarConfirmacao } from "../actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

export function FormReenviar() {
  const [estado, acao, enviando] = useActionState(reenviarConfirmacao, undefined);
  return (
    <form action={acao} className="flex w-full flex-col gap-2 border-t border-border pt-5 text-left">
      <Label htmlFor="email-reenviar">Receber um link novo</Label>
      <div className="flex gap-2">
        <Input id="email-reenviar" name="email" type="email" required placeholder="voce@email.com" autoComplete="email" className="min-w-0 flex-1" />
        <Button variant="outline" disabled={enviando} className="shrink-0">{enviando ? "Enviando…" : "Enviar"}</Button>
      </div>
      {(estado?.ok || estado?.erro) && (
        <Aviso tipo={estado.erro ? "erro" : "ok"}>{estado.ok ?? estado.erro}</Aviso>
      )}
    </form>
  );
}
