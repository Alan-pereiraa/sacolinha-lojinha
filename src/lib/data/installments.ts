import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { one, toCamel } from "@/lib/data/rows";
import { todayBrazil } from "@/lib/domain/installments";
import type { Installment } from "@/lib/types";

const INSTALLMENT_COLUMNS =
  "id, sale_id, number, installment_count, amount, due_on, paid_at, reminder_count, last_reminder_on, " +
  "sales(customer_name, customer_whatsapp, auto_reminders, created_at, sale_items(product_name, size, quantity))";

type SaleRow = { customer_name: string | null; customer_whatsapp: string | null; auto_reminders: boolean; created_at: string; sale_items?: unknown[] };

function toInstallment(row: Record<string, unknown>): Installment {
  const { sales, ...rest } = row as Record<string, unknown> & { sales: SaleRow | SaleRow[] | null };
  const installment = toCamel<Omit<Installment, "sale">>(rest);
  const sale = one(sales);
  return {
    ...installment,
    amount: Number(installment.amount),
    sale: sale
      ? {
          customerName: sale.customer_name,
          customerWhatsapp: sale.customer_whatsapp,
          autoReminders: sale.auto_reminders,
          createdAt: sale.created_at,
          items: toCamel(sale.sale_items ?? []),
        }
      : null,
  };
}

export async function listUnpaidInstallments(storeId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("installments")
    .select(INSTALLMENT_COLUMNS)
    .eq("store_id", storeId)
    .is("paid_at", null)
    .order("due_on", { ascending: true });
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(toInstallment);
}

export async function listRecentlyPaidInstallments(storeId: string, days = 30) {
  const supabase = await createClient();
  const brazilMidnight = new Date(`${todayBrazil()}T03:00:00Z`).getTime();
  const since = new Date(brazilMidnight - days * 86_400_000).toISOString();
  const { data } = await supabase
    .from("installments")
    .select(INSTALLMENT_COLUMNS)
    .eq("store_id", storeId)
    .gte("paid_at", since)
    .order("paid_at", { ascending: false });
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(toInstallment);
}

export async function getUnpaidInstallment(storeId: string, installmentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("installments")
    .select(INSTALLMENT_COLUMNS)
    .eq("id", installmentId)
    .eq("store_id", storeId)
    .maybeSingle();
  const installment = data ? toInstallment(data as unknown as Record<string, unknown>) : null;
  return installment && !installment.paidAt ? installment : null;
}

export async function setInstallmentPaid(storeId: string, installmentId: string, paid: boolean) {
  const supabase = await createClient();
  await supabase
    .from("installments")
    .update({ paid_at: paid ? new Date().toISOString() : null })
    .eq("id", installmentId)
    .eq("store_id", storeId);
}

export async function changeDueDate(storeId: string, installmentId: string, dueOn: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("installments")
    .update({ due_on: dueOn, overdue_reminder_count: 0, last_reminder_on: null })
    .eq("id", installmentId)
    .eq("store_id", storeId);
  return { error: error?.message ?? null };
}

export async function registerManualReminder(storeId: string, installment: Pick<Installment, "id" | "reminderCount">) {
  const supabase = await createClient();
  await supabase
    .from("installments")
    .update({ last_reminder_on: todayBrazil(), reminder_count: installment.reminderCount + 1 })
    .eq("id", installment.id)
    .eq("store_id", storeId);
}

export type DueReminderKind = "before" | "due_today" | "overdue";

export type DueReminder = {
  installmentId: string;
  kind: DueReminderKind;
  storeName: string;
  storeSlug: string;
  whatsappInstance: string;
  messageTemplate: string | null;
  pixKey: string | null;
  customerName: string | null;
  customerWhatsapp: string;
  number: number;
  installmentCount: number;
  amount: number;
  dueOn: string;
};

export async function listDueReminders(secret: string) {
  const { data, error } = await createPublicClient().rpc("due_reminders", { p_secret: secret });
  return { reminders: toCamel<DueReminder[]>(data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })), error: error?.message ?? null };
}

export async function recordReminder(secret: string, installmentId: string, kind: DueReminderKind) {
  const { error } = await createPublicClient().rpc("record_reminder", { p_secret: secret, p_installment: installmentId, p_kind: kind });
  return { error: error?.message ?? null };
}
