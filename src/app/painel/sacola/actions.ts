"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { productsTag } from "@/lib/cache-tags";
import { closeBag, openBag } from "@/lib/data/bags";
import { getMyStore } from "@/lib/data/stores";
import { createSupplier, updateSupplier } from "@/lib/data/suppliers";
import { returnDate } from "@/lib/domain/bags";
import { friendlyError } from "@/lib/errors";
import type { ActionState } from "@/lib/types";

const NEW_SUPPLIER = "new";

export async function closeBagAction(bagId: string) {
  const { store } = await getMyStore();
  await closeBag(store.id, bagId);
  updateTag(productsTag(store.id));
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola/acerto/${bagId}`);
}

const openBagSchema = z.object({
  supplierId: z.string().optional().default(""),
  newSupplierName: z.string().trim().max(60).optional().default(""),
  name: z.string().trim().min(2, "Dê um nome para a sacola."),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  termDays: z.coerce.number().int().min(7).max(180),
  commissionRate: z.coerce.number().min(0).max(100),
});

export async function openBagAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { store } = await getMyStore();
  const parsed = openBagSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados da sacola." };
  const data = parsed.data;

  let supplierId = data.supplierId;
  if (!supplierId || supplierId === NEW_SUPPLIER) {
    if (data.newSupplierName.length < 2) return { error: "Diga o nome da empresa dessa sacola." };
    const created = await createSupplier(store.id, { name: data.newSupplierName, commissionRate: data.commissionRate, defaultTermDays: data.termDays });
    if (created.error || !created.id) return { error: friendlyError(created.error ?? "") };
    supplierId = created.id;
  }

  const { id, error } = await openBag(store.id, {
    supplierId,
    name: data.name,
    receivedOn: data.receivedOn,
    returnBy: returnDate(data.receivedOn, data.termDays),
    commissionRate: data.commissionRate,
  });
  if (error || !id) return { error: friendlyError(error ?? "") };
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola?sacola=${id}`);
}

const supplierSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Nome muito curto.").max(60),
  commissionRate: z.coerce.number().min(0).max(100),
  defaultTermDays: z.coerce.number().int().min(7).max(180),
});

export async function saveSupplierAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { store } = await getMyStore();
  const parsed = supplierSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const { error } = await updateSupplier(store.id, parsed.data);
  if (error) return { error: friendlyError(error) };
  revalidatePath("/painel", "layout");
  return { ok: "Empresa salva." };
}
