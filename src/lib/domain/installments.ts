import { formatBRL } from "@/lib/domain/format";

export const DEFAULT_REMINDER_MESSAGE =
  "Oi, {nome}! Tudo bem? Passando para lembrar do seu caderninho na {loja}: parcela {parcela} de {valor}, que {situacao}.{pix} Qualquer dúvida é só me chamar!";

export const REMINDER_PLACEHOLDERS = ["{nome}", "{loja}", "{parcela}", "{valor}", "{situacao}", "{vencimento}", "{pix}"];

export const MAX_INSTALLMENTS = 6;

export function todayBrazil(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
}

export function daysBetween(fromIso: string, toIso: string) {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function dueLabel(dueOn: string, today = todayBrazil()) {
  const days = daysBetween(today, dueOn);
  if (days === 0) return "vence hoje";
  if (days === 1) return "vence amanhã";
  if (days > 1) return `vence em ${dayMonth(dueOn)}`;
  return `venceu em ${dayMonth(dueOn)}`;
}

export type InstallmentStatus = "paid" | "overdue" | "today" | "soon" | "later";

export function installmentStatus(installment: { dueOn: string; paidAt: string | null }, today = todayBrazil()): InstallmentStatus {
  if (installment.paidAt) return "paid";
  const days = daysBetween(today, installment.dueOn);
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 7) return "soon";
  return "later";
}

export function buildReminderMessage(
  template: string | null | undefined,
  data: {
    customerName: string | null;
    storeName: string;
    number: number;
    installmentCount: number;
    amount: number;
    dueOn: string;
    pixKey?: string | null;
  },
  today = todayBrazil(),
) {
  const firstName = (data.customerName ?? "").trim().split(/\s+/)[0] || "tudo bem";
  const pix = data.pixKey?.trim() ? ` Se preferir, o Pix é: ${data.pixKey.trim()}.` : "";
  const replacements: Record<string, string> = {
    "{nome}": firstName,
    "{loja}": data.storeName,
    "{parcela}": data.installmentCount > 1 ? `${data.number}/${data.installmentCount}` : "única",
    "{valor}": formatBRL(data.amount),
    "{situacao}": dueLabel(data.dueOn, today),
    "{vencimento}": `${data.dueOn.slice(8, 10)}/${data.dueOn.slice(5, 7)}/${data.dueOn.slice(0, 4)}`,
    "{pix}": pix,
  };
  let text = template?.trim() || DEFAULT_REMINDER_MESSAGE;
  for (const [placeholder, value] of Object.entries(replacements)) text = text.split(placeholder).join(value);
  return text.replace(/\s+\./g, ".").trim();
}

export function addDays(iso: string, days: number) {
  const date = new Date(iso + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function addMonthsClamped(iso: string, months: number) {
  const date = new Date(iso + "T12:00:00");
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return date.toISOString().slice(0, 10);
}

export function installmentSchedule(params: {
  total: number;
  count: number;
  today: string;
  firstDueOn?: string | null;
  dueByBagReturn?: string | null;
}) {
  const { total, count, today, firstDueOn, dueByBagReturn } = params;
  const base = Math.trunc((total / count) * 100) / 100;
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const amount = number === count ? Math.round((total - base * (count - 1)) * 100) / 100 : base;
    if (dueByBagReturn) {
      const days = Math.max(0, daysBetween(today, dueByBagReturn));
      return { number, amount, dueOn: addDays(today, Math.ceil((days * number) / count)) };
    }
    return { number, amount, dueOn: addMonthsClamped(firstDueOn ?? addDays(today, 30), index) };
  });
}
