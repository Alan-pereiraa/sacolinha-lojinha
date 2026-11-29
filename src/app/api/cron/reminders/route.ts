import { NextResponse, type NextRequest } from "next/server";
import { CONFIG_OK } from "@/lib/config";
import { listDueReminders, recordReminder } from "@/lib/data/installments";
import { buildReminderMessage, todayBrazil } from "@/lib/domain/installments";
import { MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS, MIN_DELAY_BETWEEN_MESSAGES_MS } from "@/lib/domain/broadcast";
import * as whatsapp from "@/lib/whatsapp/evolution";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_REMINDERS_PER_RUN = 40;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!CONFIG_OK) return NextResponse.json({ ok: true, notice: "Supabase not configured (demo mode)" });
  if (!whatsapp.isEvolutionConfigured) return NextResponse.json({ ok: true, notice: "Evolution API not configured: nothing sent" });

  const { reminders, error } = await listDueReminders(secret);
  if (error) {
    console.error("[reminders] failed to list", error);
    return NextResponse.json({ error: "failed to list reminders" }, { status: 500 });
  }

  const today = todayBrazil();
  const disconnected = new Set<string>();
  let sent = 0;
  let failed = 0;

  for (const reminder of reminders.slice(0, MAX_REMINDERS_PER_RUN)) {
    if (disconnected.has(reminder.whatsappInstance)) continue;
    const state = await whatsapp.connectionState(reminder.whatsappInstance).catch(() => "close" as const);
    if (state !== "open") {
      disconnected.add(reminder.whatsappInstance);
      continue;
    }
    const text = buildReminderMessage(
      reminder.messageTemplate,
      {
        customerName: reminder.customerName,
        storeName: reminder.storeName,
        number: reminder.number,
        installmentCount: reminder.installmentCount,
        amount: reminder.amount,
        dueOn: reminder.dueOn,
        pixKey: reminder.pixKey,
      },
      today,
    );
    try {
      await whatsapp.sendText(reminder.whatsappInstance, reminder.customerWhatsapp, text);
      await recordReminder(secret, reminder.installmentId, reminder.kind);
      sent++;
    } catch (e) {
      failed++;
      console.error("[reminders] failed to send", reminder.installmentId, (e as Error).message);
    }
    await wait(MIN_DELAY_BETWEEN_MESSAGES_MS + Math.random() * MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS);
  }

  return NextResponse.json({ ok: true, today, found: reminders.length, sent, failed, disconnectedStores: disconnected.size });
}
