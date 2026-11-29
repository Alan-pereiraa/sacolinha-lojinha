"use client";

import { useActionState } from "react";
import { resendConfirmationAction } from "../actions";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function ResendConfirmationForm() {
  const [state, action, pending] = useActionState(resendConfirmationAction, undefined);
  return (
    <form action={action} className="flex w-full flex-col gap-2 border-t border-border pt-5 text-left">
      <Label htmlFor="resend-email">Receber um link novo</Label>
      <div className="flex gap-2">
        <Input id="resend-email" name="email" type="email" required placeholder="voce@email.com" autoComplete="email" className="min-w-0 flex-1" />
        <Button variant="outline" disabled={pending} className="shrink-0">{pending ? "Enviando…" : "Enviar"}</Button>
      </div>
      {(state?.ok || state?.error) && <Notice kind={state.error ? "error" : "success"}>{state.ok ?? state.error}</Notice>}
    </form>
  );
}
