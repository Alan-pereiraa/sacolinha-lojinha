"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMyStore, updateStore } from "@/lib/data/stores";
import { changeDueDate, getUnpaidInstallment, registerManualReminder, setInstallmentPaid } from "@/lib/data/installments";
import { setAutoReminders } from "@/lib/data/sales";
import { buildReminderMessage } from "@/lib/domain/installments";
import * as whatsapp from "@/lib/whatsapp/evolution";
import type { ActionState } from "@/lib/types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function markInstallmentPaidAction(installmentId: string) {
  const { store } = await getMyStore();
  await setInstallmentPaid(store.id, installmentId, true);
  revalidatePath("/painel", "layout");
}

export async function undoInstallmentPaymentAction(installmentId: string) {
  const { store } = await getMyStore();
  await setInstallmentPaid(store.id, installmentId, false);
  revalidatePath("/painel", "layout");
}

export async function changeDueDateAction(installmentId: string, dueOn: string) {
  if (!ISO_DATE.test(dueOn)) return { error: "Data inválida." };
  const { store } = await getMyStore();
  const { error } = await changeDueDate(store.id, installmentId, dueOn);
  if (error) return { error: "Não deu para mudar a data." };
  revalidatePath("/painel", "layout");
  return { ok: true as const };
}

export async function setAutoRemindersAction(saleId: string, enabled: boolean) {
  const { store } = await getMyStore();
  await setAutoReminders(store.id, saleId, enabled);
  revalidatePath("/painel/caderninho");
}

export async function sendReminderNowAction(installmentId: string): Promise<{ error?: string; ok?: string }> {
  const { store } = await getMyStore();
  if (!whatsapp.isEvolutionConfigured || !store.whatsappInstance) {
    return { error: "Conecte o WhatsApp em Divulgar para enviar daqui. Enquanto isso, use o botão “Abrir no WhatsApp”." };
  }
  const installment = await getUnpaidInstallment(store.id, installmentId);
  if (!installment) return { error: "Parcela não encontrada ou já paga." };
  const customerWhatsapp = installment.sale?.customerWhatsapp;
  if (!customerWhatsapp) return { error: "Essa venda não tem WhatsApp da cliente." };

  const text = buildReminderMessage(store.reminderMessage, {
    customerName: installment.sale?.customerName ?? null,
    storeName: store.name,
    number: installment.number,
    installmentCount: installment.installmentCount,
    amount: installment.amount,
    dueOn: installment.dueOn,
    pixKey: store.pixKey,
  });
  try {
    await whatsapp.sendText(store.whatsappInstance, customerWhatsapp, text);
  } catch {
    return { error: "O WhatsApp não respondeu. Confira a conexão em Divulgar." };
  }
  await registerManualReminder(store.id, installment);
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança enviada no WhatsApp." };
}

const reminderSettingsSchema = z.object({
  remindersEnabled: z.boolean(),
  reminderDaysBefore: z.coerce.number().int().min(0).max(15),
  reminderRepeatDays: z.coerce.number().int().min(1).max(30),
  reminderMaxOverdue: z.coerce.number().int().min(0).max(10),
  reminderMessage: z.string().trim().max(700),
  pixKey: z.string().trim().max(120),
});

export async function saveReminderSettingsAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { store } = await getMyStore();
  const parsed = reminderSettingsSchema.safeParse({ ...Object.fromEntries(form), remindersEnabled: form.get("remindersEnabled") === "on" });
  if (!parsed.success) return { error: "Confira os campos da cobrança." };
  const settings = parsed.data;
  const { error } = await updateStore(store.id, {
    ...settings,
    reminderMessage: settings.reminderMessage || null,
    pixKey: settings.pixKey || null,
  });
  if (error) return { error: "Não deu para salvar." };
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança salva!" };
}
