"use client";

import { useActionState } from "react";
import { changePasswordAction } from "./actions";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="panel flex max-w-md flex-col gap-4">
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && <Notice kind="success">{state.ok}</Notice>}
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha nova</Label>
        <Input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
      </div>
      <Button disabled={pending}>{pending ? "Salvando…" : "Salvar senha"}</Button>
    </form>
  );
}
