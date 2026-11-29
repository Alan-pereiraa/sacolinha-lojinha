"use server";

import { updatePassword } from "@/lib/data/auth";
import { getMyStore } from "@/lib/data/stores";
import type { ActionState } from "@/lib/types";

const MIN_PASSWORD_LENGTH = 8;

export async function changePasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  await getMyStore();
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  const { error } = await updatePassword(password);
  if (error) return { error: "Não deu para trocar a senha. Peça um link novo." };
  return { ok: "Senha trocada!" };
}
