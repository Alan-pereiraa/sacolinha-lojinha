"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requestPasswordReset, resendSignUpEmail, signIn, signOut as endSession, signUp } from "@/lib/data/auth";
import { isSlugAvailable } from "@/lib/data/stores";
import { normalizeWhatsapp, slugify } from "@/lib/domain/format";
import { SEGMENT_IDS } from "@/lib/domain/segments";
import { siteUrl } from "@/lib/site-url";
import type { ActionState } from "@/lib/types";

const MIN_PASSWORD_LENGTH = 8;
const MIN_SLUG_LENGTH = 3;
const RESERVED_SLUGS = ["painel", "login", "cadastro", "auth", "api", "sair", "p", "admin", "www", "esqueci"];
const DEFAULT_THEME = "purple";

function authErrorMessage(message: string) {
  if (/invalid login credentials/i.test(message)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(message)) return "Confirme seu e-mail antes de entrar. Procure a mensagem na sua caixa de entrada.";
  if (/already registered|already been registered/i.test(message)) return "Este e-mail já tem conta. Tente entrar.";
  if (/password should be at least/i.test(message)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/rate limit/i.test(message)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (/stores_slug_key|duplicate key/i.test(message)) return "Esse endereço de vitrine já está em uso. Escolha outro.";
  return "Não deu certo agora. Tente de novo em instantes.";
}

export async function signInAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const returnTo = String(form.get("returnTo") ?? "");
  if (!email || !password) return { error: "Preencha e-mail e senha." };

  const { error } = await signIn(email, password);
  if (error) return { error: authErrorMessage(error) };

  redirect(returnTo.startsWith("/painel") ? returnTo : "/painel");
}

export async function signOutAction() {
  await endSession();
  redirect("/login");
}

export async function checkSlug(input: string) {
  const slug = slugify(input);
  if (slug.length < MIN_SLUG_LENGTH) return { ok: false, slug, reason: "Use pelo menos 3 letras." };
  if (RESERVED_SLUGS.includes(slug)) return { ok: false, slug, reason: "Esse endereço é reservado. Escolha outro." };
  const { available } = await isSlugAvailable(slug);
  return available ? { ok: true, slug } : { ok: false, slug, reason: "Esse endereço já está em uso." };
}

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Conte seu nome."),
  email: z.email("E-mail inválido."),
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 10 && v.length <= 13, "WhatsApp com DDD, ex.: (42) 99999-0000."),
  password: z.string().min(MIN_PASSWORD_LENGTH, "A senha precisa ter pelo menos 8 caracteres."),
  storeName: z.string().trim().min(2, "Dê um nome para a loja."),
  storeSlug: z
    .string()
    .transform(slugify)
    .refine((v) => v.length >= MIN_SLUG_LENGTH, "O endereço precisa ter pelo menos 3 letras.")
    .refine((v) => !RESERVED_SLUGS.includes(v), "Esse endereço é reservado. Escolha outro."),
  city: z.string().trim().optional(),
  segment: z.enum(SEGMENT_IDS, { error: "Escolha o que você revende." }),
  supplierName: z.string().trim().min(2, "Diga o nome da empresa que te passa a sacola.").max(60),
  bagReceivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe quando recebeu a sacola."),
  bagTermDays: z.coerce.number().int().min(7).max(180),
  commissionRate: z.coerce.number().min(0).max(100),
  terms: z.literal("on", { error: "Aceite os termos para continuar." }),
});

export async function signUpAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const data = parsed.data;

  const { available } = await isSlugAvailable(data.storeSlug);
  if (!available) return { error: "Esse endereço de vitrine já está em uso. Escolha outro." };

  const { hasSession, error } = await signUp(
    data.email,
    data.password,
    {
      name: data.name,
      whatsapp: normalizeWhatsapp(data.whatsapp),
      store_name: data.storeName,
      store_slug: data.storeSlug,
      city: data.city ?? "",
      theme: DEFAULT_THEME,
      segment: data.segment,
      supplier_name: data.supplierName,
      bag_received_on: data.bagReceivedOn,
      bag_term_days: String(data.bagTermDays),
      commission_rate: String(data.commissionRate),
    },
    `${await siteUrl()}/auth/confirm?next=/painel`,
  );
  if (error) return { error: authErrorMessage(error) };

  if (hasSession) redirect("/painel");
  return { ok: "Quase lá! Enviamos um link para o seu e-mail. Clique nele para ativar a sua loja." };
}

export async function forgotPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { error: "Informe seu e-mail." };
  await requestPasswordReset(email, `${await siteUrl()}/auth/confirm?next=/painel/senha`);
  return { ok: "Se existir uma conta com esse e-mail, você vai receber um link para criar uma senha nova." };
}

export async function resendConfirmationAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Informe um e-mail válido." };
  const { error } = await resendSignUpEmail(email, `${await siteUrl()}/auth/confirm?next=/painel`);
  if (error && /rate|seconds|too many/i.test(error)) {
    return { error: "Espere um minutinho antes de pedir outro link." };
  }
  return { ok: "Se esse e-mail tiver um cadastro esperando confirmação, um link novo vai chegar em instantes. Confira também o spam." };
}
