"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { DEFAULT_REMINDER_MESSAGE, REMINDER_PLACEHOLDERS, addDays, buildReminderMessage } from "@/lib/domain/installments";
import { Notice } from "@/components/notice";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { saveReminderSettingsAction } from "./actions";

export type ReminderSettings = {
  storeName: string;
  remindersEnabled: boolean;
  reminderDaysBefore: number;
  reminderRepeatDays: number;
  reminderMaxOverdue: number;
  reminderMessage: string;
  pixKey: string;
};

const DAYS_BEFORE_OPTIONS = [1, 2, 3, 5, 7];
const REPEAT_DAYS_OPTIONS = [1, 2, 3, 5, 7, 15];
const MAX_OVERDUE_OPTIONS = [0, 1, 2, 3, 5];
const PREVIEW_SAMPLE = { customerName: "Juliana", number: 1, installmentCount: 3, amount: 33.3 };

export function ReminderSettingsForm({ settings, whatsappConnected, today }: { settings: ReminderSettings; whatsappConnected: boolean; today: string }) {
  const [state, action, pending] = useActionState(saveReminderSettingsAction, undefined);
  const [message, setMessage] = useState(settings.reminderMessage || DEFAULT_REMINDER_MESSAGE);
  const [pixKey, setPixKey] = useState(settings.pixKey);
  const [daysBefore, setDaysBefore] = useState(settings.reminderDaysBefore);

  const preview = buildReminderMessage(
    message,
    { ...PREVIEW_SAMPLE, storeName: settings.storeName, dueOn: addDays(today, Math.max(daysBefore, 1)), pixKey },
    today,
  );

  return (
    <form action={action} className="panel flex flex-col gap-4">
      <div>
        <h2 className="heading text-2xl">Lembretes no WhatsApp</h2>
        <p className="text-sm text-muted-foreground">Saem todo dia por volta das 9h, só para vendas com WhatsApp e lembretes ligados.</p>
      </div>

      {!whatsappConnected && (
        <p className="rounded-md bg-[#FFF1D6] px-3.5 py-3 text-[13px] text-[#5C3A00]">
          O WhatsApp da loja ainda não está conectado, então os lembretes automáticos não saem. Enquanto isso, use “Abrir no WhatsApp” em cada parcela.{" "}
          <Link href="/painel/divulgar" className="font-bold underline">Conectar</Link>
        </p>
      )}
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && <Notice kind="success">{state.ok}</Notice>}

      <label className="flex items-center justify-between gap-3 rounded-md bg-background px-4 py-3">
        <span className="font-semibold">Cobrança automática</span>
        <input type="checkbox" name="remindersEnabled" defaultChecked={settings.remindersEnabled} className="size-6 accent-primary" />
      </label>

      <div className="grid grid-cols-1 gap-3">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Avisar quantos dias <strong>antes</strong></span>
          <NativeSelect name="reminderDaysBefore" value={daysBefore} onChange={(e) => setDaysBefore(Number(e.target.value))} className="h-11 w-28 px-3">
            <option value={0}>não avisar</option>
            {DAYS_BEFORE_OPTIONS.map((n) => <option key={n} value={n}>{n} {n === 1 ? "dia" : "dias"}</option>)}
          </NativeSelect>
        </label>
        <p className="-mt-1 text-[13px] text-muted-foreground">E sempre no próprio dia do vencimento.</p>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Se atrasar, repetir a cada</span>
          <NativeSelect name="reminderRepeatDays" defaultValue={settings.reminderRepeatDays} className="h-11 w-28 px-3">
            {REPEAT_DAYS_OPTIONS.map((n) => <option key={n} value={n}>{n} {n === 1 ? "dia" : "dias"}</option>)}
          </NativeSelect>
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Máximo de lembretes depois de vencida</span>
          <NativeSelect name="reminderMaxOverdue" defaultValue={settings.reminderMaxOverdue} className="h-11 w-28 px-3">
            {MAX_OVERDUE_OPTIONS.map((n) => <option key={n} value={n}>{n === 0 ? "nenhum" : n}</option>)}
          </NativeSelect>
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pixKey">Sua chave Pix (vai na mensagem)</Label>
        <Input id="pixKey" name="pixKey" value={pixKey} onChange={(e) => setPixKey(e.target.value)} maxLength={120} placeholder="CPF, e-mail, celular ou chave aleatória" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reminderMessage">Mensagem</Label>
        <Textarea id="reminderMessage" name="reminderMessage" rows={5} maxLength={700} value={message} onChange={(e) => setMessage(e.target.value)} className="text-sm" />
        <p className="text-[12px] text-muted-foreground">
          Use: {REMINDER_PLACEHOLDERS.join(" ")}.{" "}
          <button type="button" onClick={() => setMessage(DEFAULT_REMINDER_MESSAGE)} className="font-semibold text-primary underline">Voltar ao padrão</button>
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-md bg-[#E7DDD3] p-3">
        <span className="text-[11px] font-bold text-[#5C4A3D]">Prévia</span>
        <p className="self-end rounded-md rounded-tr-sm bg-[#D9FDD3] px-3 py-2 text-[14px] whitespace-pre-line text-[#111B21] shadow-sm">{preview}</p>
      </div>

      <Button disabled={pending}>{pending ? "Salvando…" : "Salvar lembretes"}</Button>
    </form>
  );
}
