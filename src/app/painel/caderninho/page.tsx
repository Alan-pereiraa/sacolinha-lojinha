import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { listRecentlyPaidInstallments, listUnpaidInstallments } from "@/lib/data/installments";
import { formatBRL, initials, whatsappLink } from "@/lib/domain/format";
import { withSize } from "@/lib/domain/sizes";
import { buildReminderMessage, installmentStatus, todayBrazil } from "@/lib/domain/installments";
import { isEvolutionConfigured } from "@/lib/whatsapp/evolution";
import type { Installment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { setAutoRemindersAction } from "./actions";
import { InstallmentActions } from "./installment-actions";
import { ReminderSettingsForm } from "./reminder-settings-form";

export const metadata: Metadata = { title: "Caderninho" };

const formatPhone = (whatsapp: string) => whatsapp.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
const sumAmounts = (list: Installment[]) => list.reduce((sum, i) => sum + i.amount, 0);

export default async function TabPage({ searchParams }: PageProps<"/painel/caderninho">) {
  const { aba } = await searchParams;
  const showPaid = aba === "recebidas";
  const { store } = await getMyStore();
  const today = todayBrazil();
  const installments = showPaid ? await listRecentlyPaidInstallments(store.id) : await listUnpaidInstallments(store.id);

  const bySale = new Map<string, { sale: Installment["sale"]; installments: Installment[] }>();
  for (const installment of installments) {
    const group = bySale.get(installment.saleId) ?? { sale: installment.sale, installments: [] };
    group.installments.push(installment);
    bySale.set(installment.saleId, group);
  }

  const unpaid = showPaid ? [] : installments;
  const totalOpen = sumAmounts(unpaid);
  const overdue = sumAmounts(unpaid.filter((i) => installmentStatus(i, today) === "overdue"));
  const dueThisWeek = sumAmounts(unpaid.filter((i) => ["today", "soon"].includes(installmentStatus(i, today))));
  const whatsappConnected = isEvolutionConfigured && Boolean(store.whatsappInstance);

  const tabs = [
    { href: "/painel/caderninho", label: "Em aberto", active: !showPaid },
    { href: "/painel/caderninho?aba=recebidas", label: "Recebidas (30 dias)", active: showPaid },
  ];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading text-4xl">Caderninho</h1>
          <p className="text-muted-foreground">Quem levou para pagar depois, quando vence e os lembretes no WhatsApp.</p>
        </div>
        <Button asChild><Link href="/painel/vender">Nova venda no caderninho</Link></Button>
      </header>

      {!showPaid && (
        <section className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <div className="panel"><p className="text-sm text-muted-foreground">A receber</p><p className="text-3xl font-bold text-primary">{formatBRL(totalOpen)}</p></div>
          <div className="panel"><p className="text-sm text-muted-foreground">Vence nos próximos 7 dias</p><p className="text-3xl font-bold">{formatBRL(dueThisWeek)}</p></div>
          <div className={`rounded-md p-6 ${overdue > 0 ? "bg-[#FFF1D6]" : "bg-card"}`}>
            <p className="text-sm text-muted-foreground">Atrasado</p>
            <p className={`text-3xl font-bold ${overdue > 0 ? "text-[#9A3412]" : ""}`}>{formatBRL(overdue)}</p>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          <nav aria-label="Filtrar" className="flex gap-1 self-start rounded-full bg-card p-1">
            {tabs.map((tab) => (
              <Link key={tab.href} href={tab.href} aria-current={tab.active ? "page" : undefined} className={`rounded-full px-4 py-2.5 text-sm font-bold ${tab.active ? "bg-primary text-white" : "text-foreground"}`}>
                {tab.label}
              </Link>
            ))}
          </nav>

          {bySale.size === 0 && (
            <p className="panel text-center text-muted-foreground">
              {showPaid ? "Nada recebido nos últimos 30 dias." : "Ninguém devendo. Que beleza!"}
            </p>
          )}

          {[...bySale.entries()].map(([saleId, { sale, installments: saleInstallments }]) => {
            const customerName = sale?.customerName ?? "Sem nome";
            const owed = sumAmounts(saleInstallments.filter((i) => !i.paidAt));
            const items = sale?.items.map((i) => withSize(i.productName, i.size)).join(", ");
            return (
              <article key={saleId} className="panel flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-border text-sm font-bold text-primary">{initials(customerName)}</span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{customerName}</span>
                    {items && <span className="truncate text-[13px] text-muted-foreground">{items}</span>}
                    <span className="text-[13px] text-muted-foreground">
                      {sale?.customerWhatsapp ? `WhatsApp ${formatPhone(sale.customerWhatsapp)}` : "Sem WhatsApp"}
                    </span>
                  </div>
                  {!showPaid && <span className="text-lg font-bold text-primary">{formatBRL(owed)}</span>}
                </div>

                {!showPaid && sale?.customerWhatsapp && (
                  <form action={setAutoRemindersAction.bind(null, saleId, !sale.autoReminders)} className="flex items-center justify-between gap-3 rounded-md bg-background px-3.5 py-2.5 text-sm">
                    <span>Lembretes automáticos: <strong>{sale.autoReminders ? "ligados" : "desligados"}</strong></span>
                    <button className="font-bold text-primary">{sale.autoReminders ? "Desligar" : "Ligar"}</button>
                  </form>
                )}

                <ul className="flex flex-col">
                  {saleInstallments.map((installment) => {
                    const message = buildReminderMessage(
                      store.reminderMessage,
                      {
                        customerName: sale?.customerName ?? null,
                        storeName: store.name,
                        number: installment.number,
                        installmentCount: installment.installmentCount,
                        amount: installment.amount,
                        dueOn: installment.dueOn,
                        pixKey: store.pixKey,
                      },
                      today,
                    );
                    return (
                      <li key={installment.id} className="border-t border-border py-3 first:border-0">
                        <InstallmentActions
                          installment={{
                            id: installment.id,
                            number: installment.number,
                            installmentCount: installment.installmentCount,
                            amount: installment.amount,
                            dueOn: installment.dueOn,
                            paidAt: installment.paidAt,
                            reminderCount: installment.reminderCount,
                            lastReminderOn: installment.lastReminderOn,
                          }}
                          status={installmentStatus(installment, today)}
                          whatsappUrl={whatsappLink(sale?.customerWhatsapp, message)}
                          canSendDirectly={whatsappConnected && Boolean(sale?.customerWhatsapp)}
                          today={today}
                        />
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </section>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:sticky lg:top-6">
          <ReminderSettingsForm
            settings={{
              storeName: store.name,
              remindersEnabled: store.remindersEnabled ?? true,
              reminderDaysBefore: store.reminderDaysBefore ?? 1,
              reminderRepeatDays: store.reminderRepeatDays ?? 3,
              reminderMaxOverdue: store.reminderMaxOverdue ?? 3,
              reminderMessage: store.reminderMessage ?? "",
              pixKey: store.pixKey ?? "",
            }}
            whatsappConnected={whatsappConnected}
            today={today}
          />
        </aside>
      </div>
    </>
  );
}
