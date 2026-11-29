"use client";

import { useState, useTransition } from "react";
import { formatBRL } from "@/lib/domain/format";
import type { InstallmentStatus } from "@/lib/domain/installments";
import { ChatIcon, CheckIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { changeDueDateAction, markInstallmentPaidAction, sendReminderNowAction, undoInstallmentPaymentAction } from "./actions";

const STATUS_BADGES: Record<InstallmentStatus, { label: string; className: string }> = {
  paid: { label: "Recebida", className: "bg-muted text-primary" },
  overdue: { label: "Atrasada", className: "bg-[#FFF1D6] text-[#9A3412]" },
  today: { label: "Vence hoje", className: "bg-primary text-white" },
  soon: { label: "Vence logo", className: "bg-border text-foreground" },
  later: { label: "A vencer", className: "bg-background text-muted-foreground" },
};

const brDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;

export type InstallmentView = {
  id: string;
  number: number;
  installmentCount: number;
  amount: number;
  dueOn: string;
  paidAt: string | null;
  reminderCount: number;
  lastReminderOn: string | null;
};

export function InstallmentActions({
  installment,
  status,
  whatsappUrl,
  canSendDirectly,
  today,
}: {
  installment: InstallmentView;
  status: InstallmentStatus;
  whatsappUrl: string | null;
  canSendDirectly: boolean;
  today: string;
}) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ success: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [newDueOn, setNewDueOn] = useState(installment.dueOn);
  const badge = STATUS_BADGES[status];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="font-semibold">{installment.installmentCount > 1 ? `Parcela ${installment.number}/${installment.installmentCount}` : "Parcela única"}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>{badge.label}</span>
        <span className="ml-auto font-bold">{formatBRL(installment.amount)}</span>
      </div>
      <p className="text-[13px] text-muted-foreground">
        {installment.paidAt
          ? `Recebida em ${brDate(installment.paidAt.slice(0, 10))}`
          : `${status === "overdue" ? "Venceu" : "Vence"} em ${brDate(installment.dueOn)}`}
        {installment.reminderCount > 0 &&
          !installment.paidAt &&
          ` · ${installment.reminderCount} ${installment.reminderCount === 1 ? "lembrete enviado" : "lembretes enviados"}${installment.lastReminderOn ? `, último em ${brDate(installment.lastReminderOn)}` : ""}`}
      </p>

      {installment.paidAt ? (
        <button
          disabled={pending}
          onClick={() => startTransition(async () => { await undoInstallmentPaymentAction(installment.id); })}
          className="self-start text-[13px] font-semibold text-muted-foreground underline"
        >
          Desfazer recebimento
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button disabled={pending} onClick={() => startTransition(async () => { await markInstallmentPaidAction(installment.id); })} size="sm" className="h-10 px-4">
            <CheckIcon size={16} /> Recebi
          </Button>
          {canSendDirectly && (
            <Button
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await sendReminderNowAction(installment.id);
                  setFeedback(result.error ? { success: false, text: result.error } : { success: true, text: result.ok ?? "Enviado!" });
                })
              }
              variant="secondary"
              size="sm"
              className="h-10 px-4"
            >
              <ChatIcon size={16} /> {pending ? "Enviando…" : "Cobrar agora"}
            </Button>
          )}
          {whatsappUrl && (
            <Button asChild variant="outline" size="sm" className="h-10 border-border px-4">
              <a href={whatsappUrl} target="_blank" rel="noopener">Abrir no WhatsApp</a>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setEditing((v) => !v)} className="h-10 px-3 text-muted-foreground">
            Mudar data
          </Button>
        </div>
      )}

      {editing && !installment.paidAt && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await changeDueDateAction(installment.id, newDueOn);
              if (result.error) setFeedback({ success: false, text: result.error });
              else setEditing(false);
            });
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <label htmlFor={`due-${installment.id}`} className="text-sm">Novo vencimento</label>
          <Input id={`due-${installment.id}`} type="date" min={today} value={newDueOn} onChange={(e) => setNewDueOn(e.target.value)} className="h-10 w-auto px-3" />
          <Button size="sm" disabled={pending} className="h-10 px-4">Salvar</Button>
        </form>
      )}

      {feedback && <Notice kind={feedback.success ? "success" : "error"}>{feedback.text}</Notice>}
    </div>
  );
}
