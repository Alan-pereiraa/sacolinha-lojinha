"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { BarcodeReader } from "@/components/barcode-reader";
import { ProductPhoto } from "@/components/product-photo";
import { BarcodeIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { thumbnailUrl } from "@/lib/domain/photos";
import { formatBRL } from "@/lib/domain/format";
import { MAX_INSTALLMENTS, addDays, installmentSchedule } from "@/lib/domain/installments";
import { isOneSize, withSize } from "@/lib/domain/sizes";
import type { CheckoutItem } from "@/lib/data/products";
import type { PaymentMethod } from "@/lib/types";
import { finalizeSaleAction, findByBarcodeAction } from "./actions";

type CartItem = CheckoutItem & { quantity: number };
type DueMode = "date" | "bag";
type Feedback = { success: boolean; text: string; unknownBarcode?: string };

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "pix", label: "Pix", hint: "na hora" },
  { id: "card", label: "Cartão", hint: "débito ou crédito" },
  { id: "cash", label: "Dinheiro", hint: "com troco" },
  { id: "tab", label: "Caderninho", hint: "paga depois, em parcelas" },
];

const INSTALLMENT_OPTIONS = Array.from({ length: MAX_INSTALLMENTS }, (_, i) => i + 1);
const SUCCESS_FEEDBACK_MS = 2500;
const DEFAULT_FIRST_DUE_IN_DAYS = 30;
const MIN_WHATSAPP_DIGITS = 10;

const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function Checkout({ openBags, today }: { openBags: { label: string; returnBy: string }[]; today: string }) {
  const defaultFirstDueOn = addDays(today, DEFAULT_FIRST_DUE_IN_DAYS);
  const [items, setItems] = useState<CartItem[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [typedBarcode, setTypedBarcode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [installmentCount, setInstallmentCount] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [dueMode, setDueMode] = useState<DueMode>("date");
  const [firstDueOn, setFirstDueOn] = useState(defaultFirstDueOn);
  const [autoReminders, setAutoReminders] = useState(true);
  const [completedTotal, setCompletedTotal] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const [finishing, startTransition] = useTransition();
  const feedbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const itemsRef = useRef<CartItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const notify = useCallback((next: Feedback) => {
    setFeedback(next);
    clearTimeout(feedbackTimer.current);
    if (next.success) feedbackTimer.current = setTimeout(() => setFeedback(null), SUCCESS_FEEDBACK_MS);
  }, []);

  const addByBarcode = useCallback(
    async (raw: string) => {
      const barcode = raw.trim();
      if (!barcode) return;
      setSearching(true);
      const found = await findByBarcodeAction(barcode);
      setSearching(false);
      if (!found) {
        notify({ success: false, text: `Código ${barcode} não está cadastrado.`, unknownBarcode: barcode });
        return;
      }
      const inCart = itemsRef.current.find((i) => i.variantId === found.variantId);
      if ((inCart?.quantity ?? 0) + 1 > found.stock) {
        notify({ success: false, text: `Sem estoque de ${withSize(found.name, found.size)}.` });
        return;
      }
      setItems((current) =>
        current.some((i) => i.variantId === found.variantId)
          ? current.map((i) => (i.variantId === found.variantId ? { ...i, quantity: i.quantity + 1 } : i))
          : [...current, { ...found, quantity: 1 }],
      );
      notify({ success: true, text: `${withSize(found.name, found.size)} adicionado` });
    },
    [notify],
  );

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const commission = items.reduce((sum, i) => sum + (i.price * i.quantity * i.commissionRate) / 100, 0);
  const itemReturnDates = items.map((i) => i.returnBy).filter((d): d is string => Boolean(d)).sort();
  const dueBag =
    itemReturnDates.length > 0
      ? { label: items.length > 1 && new Set(itemReturnDates).size > 1 ? "Sacola que fecha primeiro" : "Sacola dos produtos", returnBy: itemReturnDates[0] }
      : openBags[0] ?? null;
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const isTab = paymentMethod === "tab";
  const schedulePreview = installmentSchedule({
    total,
    count: installmentCount,
    today,
    firstDueOn,
    dueByBagReturn: dueMode === "bag" ? dueBag?.returnBy ?? null : null,
  });

  function resetForm() {
    setItems([]);
    setCustomerName("");
    setCustomerWhatsapp("");
    setDueMode("date");
    setFirstDueOn(defaultFirstDueOn);
    setAutoReminders(true);
    setPaymentMethod("pix");
    setInstallmentCount(1);
  }

  function finish() {
    startTransition(async () => {
      const result = await finalizeSaleAction({
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        paymentMethod,
        installmentCount: isTab ? installmentCount : 1,
        customerName: customerName || undefined,
        customerWhatsapp: customerWhatsapp || undefined,
        dueMode,
        firstDueOn,
        autoReminders,
      });
      if ("error" in result && result.error) {
        notify({ success: false, text: result.error });
        return;
      }
      setCompletedTotal(total);
      resetForm();
    });
  }

  if (completedTotal !== null) {
    return (
      <div className="panel mx-auto flex w-full max-w-lg flex-col items-center gap-4 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary text-white"><CheckIcon size={30} /></span>
        <h2 className="heading text-3xl">Venda registrada!</h2>
        <p className="text-muted-foreground">{formatBRL(completedTotal)} · os produtos já saíram da sacola.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => setCompletedTotal(null)}>Nova venda</Button>
          <Button asChild variant="outline"><Link href="/painel">Ver painel</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
        <section aria-label="Leitor de código de barras" className="flex flex-col gap-4 rounded-md bg-primary p-4 sm:p-5">
          <div className="relative">
            <BarcodeReader onScan={addByBarcode} paused={searching} className="h-64 sm:h-72" />
            {feedback && (
              <div
                role="status"
                className={`absolute inset-x-4 bottom-4 flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold ${
                  feedback.success ? "bg-card text-primary" : "bg-[#FFF1D6] text-[#7A4A00]"
                }`}
              >
                {feedback.success && <CheckIcon size={18} />}
                <span className="truncate">{feedback.text}</span>
                {feedback.unknownBarcode && (
                  <Link href={`/painel/produtos/novo?codigo=${encodeURIComponent(feedback.unknownBarcode)}`} className="shrink-0 underline">
                    Cadastrar
                  </Link>
                )}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addByBarcode(typedBarcode);
              setTypedBarcode("");
            }}
            className="flex gap-2"
          >
            <label htmlFor="barcode" className="sr-only">Código de barras</label>
            <input
              id="barcode"
              inputMode="numeric"
              autoComplete="off"
              value={typedBarcode}
              onChange={(e) => setTypedBarcode(e.target.value)}
              placeholder="Digite ou use o leitor USB: 789…"
              className="h-13 min-w-0 flex-1 rounded-full bg-card/10 px-5 text-white outline-none placeholder:text-white/60 focus:ring-2 focus:ring-petal"
            />
            <Button variant="secondary" className="h-13" disabled={searching}>
              <BarcodeIcon size={18} /> Adicionar
            </Button>
          </form>
        </section>

        <section className="panel flex flex-col gap-1">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground">Produtos bipados</h2>
            <span className="text-[13px] text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "itens"}</span>
          </div>
          {items.length === 0 && (
            <p className="rounded-md border-[1.5px] border-dashed border-border p-7 text-center text-muted-foreground">
              Nenhum produto ainda. Bipe a etiqueta para começar.
            </p>
          )}
          {items.map((item) => (
            <div key={item.variantId} className="flex items-center gap-3.5 border-t border-border py-2.5 first:border-0">
              <ProductPhoto photo={thumbnailUrl(item.photo)} category={item.category} alt="" className="h-16 w-13 shrink-0 rounded-sm" illustrationSize={36} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{item.name}</span>
                <span className="text-[13px] text-muted-foreground">{isOneSize(item.size) ? "" : `Tam. ${item.size} · `}Cód. {item.barcode}</span>
              </span>
              <span className="flex items-center gap-1 rounded-full bg-muted p-1">
                <button
                  aria-label="Diminuir"
                  onClick={() =>
                    setItems((list) => list.flatMap((x) => (x.variantId !== item.variantId ? [x] : x.quantity > 1 ? [{ ...x, quantity: x.quantity - 1 }] : [])))
                  }
                  className="size-8 rounded-full bg-card font-bold text-primary"
                >
                  −
                </button>
                <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                <button
                  aria-label="Aumentar"
                  disabled={item.quantity >= item.stock}
                  onClick={() => setItems((list) => list.map((x) => (x.variantId === item.variantId ? { ...x, quantity: x.quantity + 1 } : x)))}
                  className="size-8 rounded-full bg-card font-bold text-primary disabled:opacity-40"
                >
                  +
                </button>
              </span>
              <span className="w-24 text-right font-bold">{formatBRL(item.price * item.quantity)}</span>
              <button
                aria-label={`Remover ${item.name}`}
                onClick={() => setItems((list) => list.filter((x) => x.variantId !== item.variantId))}
                className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          ))}
        </section>

        <section className="panel flex flex-col gap-3.5">
          <h2 className="text-sm font-semibold text-muted-foreground">Pagamento</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
            {PAYMENT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={paymentMethod === option.id}
                onClick={() => setPaymentMethod(option.id)}
                className={`flex h-18 flex-col items-start justify-center rounded-md border-[1.5px] px-4.5 text-left ${
                  paymentMethod === option.id ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground"
                }`}
              >
                <span className="font-bold">{option.label}</span>
                <span className="text-[13px] opacity-85">{option.hint}</span>
              </button>
            ))}
          </div>
          {isTab && (
            <div className="flex flex-col gap-4 rounded-md bg-muted p-4">
              <div className="flex flex-wrap gap-3">
                <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                  <Label htmlFor="customer-name">Quem vai pagar</Label>
                  <Input id="customer-name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Ex.: Juliana, do salão" autoComplete="off" />
                </div>
                <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                  <Label htmlFor="customer-whatsapp">WhatsApp dela</Label>
                  <Input id="customer-whatsapp" value={customerWhatsapp} onChange={(e) => setCustomerWhatsapp(e.target.value)} inputMode="tel" placeholder="(42) 99999-0000" autoComplete="off" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-bold">Em quantas vezes?</span>
                <div className="flex flex-wrap gap-2">
                  {INSTALLMENT_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={installmentCount === n}
                      onClick={() => setInstallmentCount(n)}
                      className={`h-11 w-12 rounded-md text-sm font-bold ${installmentCount === n ? "bg-primary text-white" : "bg-card text-foreground"}`}
                    >
                      {n}x
                    </button>
                  ))}
                </div>
                {total > 0 && <span className="text-sm text-muted-foreground">{installmentCount}x de {formatBRL(total / installmentCount)}</span>}
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold">Vencimento</legend>
                <label className={`flex cursor-pointer items-center gap-3 rounded-md border-[1.5px] bg-card px-4 py-3 ${dueMode === "date" ? "border-primary" : "border-transparent"}`}>
                  <input type="radio" name="due-mode" checked={dueMode === "date"} onChange={() => setDueMode("date")} className="size-5 accent-primary" />
                  <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold">Eu escolho a data</span>
                    {dueMode === "date" && (
                      <span className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">1ª parcela em</span>
                        <Input type="date" aria-label="Data da primeira parcela" min={today} value={firstDueOn} onChange={(e) => setFirstDueOn(e.target.value)} className="h-10 w-auto px-3" />
                        {installmentCount > 1 && <span className="text-muted-foreground">e as outras a cada mês</span>}
                      </span>
                    )}
                  </span>
                </label>
                <label className={`flex items-center gap-3 rounded-md border-[1.5px] bg-card px-4 py-3 ${dueBag ? "cursor-pointer" : "opacity-50"} ${dueMode === "bag" ? "border-primary" : "border-transparent"}`}>
                  <input type="radio" name="due-mode" disabled={!dueBag} checked={dueMode === "bag"} onChange={() => setDueMode("bag")} className="size-5 accent-primary" />
                  <span className="flex flex-col">
                    <span className="font-semibold">Até o fechamento da sacola</span>
                    <span className="text-sm text-muted-foreground">
                      {dueBag ? `${dueBag.label}: devolver até ${dayMonth(dueBag.returnBy)}${installmentCount > 1 ? " (parcelas distribuídas até lá)" : ""}` : "Sem sacola aberta"}
                    </span>
                  </span>
                </label>
                {total > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {schedulePreview.map((installment) => `${installment.number}ª ${dayMonth(installment.dueOn)}`).join(" · ")}
                  </p>
                )}
              </fieldset>

              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={autoReminders} onChange={(e) => setAutoReminders(e.target.checked)} className="mt-0.5 size-5 accent-primary" />
                <span>
                  <strong>Cobrar automaticamente no WhatsApp</strong>
                  <span className="block text-muted-foreground">
                    {customerWhatsapp.replace(/\D/g, "").length >= MIN_WHATSAPP_DIGITS
                      ? "Ela recebe um lembrete nos dias que você configurou no Caderninho."
                      : "Informe o WhatsApp dela para ativar os lembretes."}
                  </span>
                </span>
              </label>
            </div>
          )}
        </section>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-md bg-primary p-7 text-white lg:sticky lg:top-6">
        <h2 className="heading text-2xl">Resumo</h2>
        <div className="flex justify-between"><span>{itemCount} {itemCount === 1 ? "item" : "itens"}</span><span>{formatBRL(total)}</span></div>
        <div className="flex justify-between">
          <span>Pagamento</span>
          <span>{isTab ? `Caderninho ${installmentCount}x de ${formatBRL(total / installmentCount)}` : PAYMENT_OPTIONS.find((o) => o.id === paymentMethod)?.label}</span>
        </div>
        <div className="h-px bg-card/25" />
        <div className="flex items-baseline justify-between"><span>Total</span><span className="text-4xl font-bold">{formatBRL(total)}</span></div>
        <div className="flex justify-between text-sm opacity-90">
          <span>Seu lucro nesta venda</span>
          <span className="font-bold">{formatBRL(commission)}</span>
        </div>
        <Button onClick={finish} disabled={items.length === 0 || finishing} className="h-14 bg-card text-base text-primary hover:bg-card/90">
          {finishing ? "Registrando…" : "Finalizar venda"}
        </Button>
      </aside>
    </div>
  );
}
