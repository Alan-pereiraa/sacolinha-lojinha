"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Check, ScanBarcode, X } from "lucide-react";
import { toast } from "sonner";
import { BarcodeReader } from "@/components/barcode-reader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { withSize } from "@/lib/domain/sizes";
import type { BarcodeLookup } from "@/lib/data/products";
import { lookupBarcodesAction, saveScanBatchAction } from "../actions";

type ExistingLookup = Extract<BarcodeLookup, { kind: "existing" }>;

type ScannedItem = {
  barcode: string;
  quantity: number;
  lookup: "pending" | BarcodeLookup;
  name: string;
  price: string;
  category: string;
  size: string;
};

type SavedList = { items: ScannedItem[]; bagId: string; price: string; category: string };

const MAX_BARCODE_LENGTH = 64;
const MAX_QUANTITY = 999;
const TOAST_DURATION_MS = 1800;

const isComplete = (item: ScannedItem) => item.name.trim().length >= 2 && /\d/.test(item.price) && item.category.trim().length > 0;
const isNew = (item: ScannedItem) => item.lookup !== "pending" && item.lookup.kind === "new";
const existingOf = (item: ScannedItem): ExistingLookup | null => (item.lookup !== "pending" && item.lookup.kind === "existing" ? item.lookup : null);

export function ScanBatch({
  storeId,
  bags,
  initialBagId,
  categories,
}: {
  storeId: string;
  bags: { id: string; label: string }[];
  initialBagId?: string;
  categories: string[];
}) {
  const storageKey = `sacolinha:scan-batch:${storeId}`;
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [bagId, setBagId] = useState(bags.some((b) => b.id === initialBagId) ? initialBagId! : (bags[0]?.id ?? ""));
  const [defaultPrice, setDefaultPrice] = useState("");
  const [defaultCategory, setDefaultCategory] = useState(categories[0] ?? "Outros");
  const [visible, setVisible] = useState(true);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<{ success: boolean; text: string } | null>(null);
  const [restored, setRestored] = useState(false);
  const [saving, startTransition] = useTransition();
  const itemsRef = useRef<ScannedItem[]>([]);
  const defaults = useRef({ price: "", category: defaultCategory });

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    defaults.current = { price: defaultPrice, category: defaultCategory };
  }, [defaultPrice, defaultCategory]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as SavedList | null;
      if (saved?.items?.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setItems(saved.items);
        if (saved.price) setDefaultPrice(saved.price);
        if (saved.category) setDefaultCategory(saved.category);
        if (saved.bagId && bags.some((b) => b.id === saved.bagId)) setBagId(saved.bagId);
        const pending = saved.items.filter((i) => i.lookup === "pending").map((i) => i.barcode);
        if (pending.length) lookup(pending);
      }
    } catch {}
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored) return;
    const saved: SavedList = { items, bagId, price: defaultPrice, category: defaultCategory };
    if (items.length) localStorage.setItem(storageKey, JSON.stringify(saved));
    else localStorage.removeItem(storageKey);
  }, [items, bagId, defaultPrice, defaultCategory, restored, storageKey]);

  const notify = useCallback((success: boolean, text: string) => {
    if (success) toast.success(text, { duration: TOAST_DURATION_MS });
    else toast.error(text);
  }, []);

  async function lookup(barcodes: string[]) {
    try {
      const answers = await lookupBarcodesAction(barcodes);
      setItems((list) =>
        list.map((item) => {
          const answer = answers.find((a) => a.barcode === item.barcode);
          return answer ? { ...item, lookup: answer } : item;
        }),
      );
    } catch {
      notify(false, "Sem conexão para conferir o código. Tente de novo.");
    }
  }

  const scan = useCallback(
    (raw: string) => {
      const barcode = raw.trim();
      if (!barcode || barcode.length > MAX_BARCODE_LENGTH) return;
      setResult(null);
      const existing = itemsRef.current.find((i) => i.barcode === barcode);
      if (existing) {
        setItems((list) => list.map((i) => (i.barcode === barcode ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + 1) } : i)));
        notify(true, `+1 · ${barcode} (${existing.quantity + 1} un.)`);
        return;
      }
      const item: ScannedItem = { barcode, quantity: 1, lookup: "pending", name: "", price: defaults.current.price, category: defaults.current.category, size: "" };
      setItems((list) => [item, ...list]);
      notify(true, `Bipado: ${barcode}`);
      lookup([barcode]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify],
  );

  const updateItem = (barcode: string, changes: Partial<ScannedItem>) => setItems((list) => list.map((i) => (i.barcode === barcode ? { ...i, ...changes } : i)));
  const removeItem = (barcode: string) => setItems((list) => list.filter((i) => i.barcode !== barcode));

  function copyFromAbove(index: number, list: ScannedItem[]) {
    const above = list[index - 1];
    if (!above) return;
    updateItem(list[index].barcode, { name: above.name, price: above.price, category: above.category });
  }

  const newItems = items.filter(isNew);
  const existingItems = items.filter((i) => existingOf(i));
  const pendingCount = items.filter((i) => i.lookup === "pending").length;
  const readyItems = newItems.filter(isComplete);
  const stockAdditions = existingItems.filter((i) => existingOf(i)!.bagOpen);
  const unitCount = items.reduce((sum, i) => sum + i.quantity, 0);

  function applyDefaultsToAll() {
    setItems((list) => list.map((i) => (isNew(i) ? { ...i, price: i.price.trim() ? i.price : defaultPrice, category: defaultCategory || i.category } : i)));
  }

  function save() {
    setResult(null);
    startTransition(async () => {
      const response = await saveScanBatchAction({
        bagId: bagId || undefined,
        visible,
        newItems: readyItems.map((i) => ({ barcode: i.barcode, quantity: i.quantity, name: i.name, price: i.price, category: i.category, size: i.size })),
        stockAdditions: stockAdditions.map((i) => ({ variantId: existingOf(i)!.variantId, quantity: i.quantity })),
      });
      if ("error" in response) {
        notify(false, response.error ?? "Não deu certo.");
        setResult({ success: false, text: response.error ?? "Não deu certo." });
        return;
      }
      const saved = new Set([...readyItems, ...stockAdditions].map((i) => i.barcode));
      setItems((list) => list.filter((i) => !saved.has(i.barcode)));
      const parts = [
        response.productCount ? `${response.productCount} ${response.productCount === 1 ? "produto cadastrado" : "produtos cadastrados"} (${response.unitCount} un.)` : "",
        response.addedCount ? `${response.addedCount} un. somadas ao estoque` : "",
      ].filter(Boolean);
      setResult({ success: true, text: `Pronto! ${parts.join(" e ")}.` });
    });
  }

  const newItemRow = (item: ScannedItem, index: number, list: ScannedItem[]) => {
    const complete = isComplete(item);
    const fieldId = (field: string) => `${field}-${item.barcode}`;
    return (
      <li key={item.barcode}>
        <Card size="sm" className={complete ? "" : "ring-2 ring-amber-400"}>
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2">
                <span className="font-mono text-muted-foreground">{item.barcode}</span>
                {!complete && <Badge variant="outline" className="border-amber-400 text-amber-700">falta nome ou preço</Badge>}
              </span>
              <span className="flex items-center gap-1">
                {index > 0 && (
                  <Button type="button" variant="ghost" size="sm" className="h-8 normal-case" onClick={() => copyFromAbove(index, list)}>
                    Copiar de cima
                  </Button>
                )}
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Tirar ${item.barcode} da lista`} onClick={() => removeItem(item.barcode)}>
                  <X />
                </Button>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex min-w-0 flex-[3_1_220px] flex-col gap-1">
                <Label htmlFor={fieldId("name")} className="text-xs">Nome</Label>
                <Input id={fieldId("name")} value={item.name} maxLength={80} onChange={(e) => updateItem(item.barcode, { name: e.target.value })} placeholder="Ex.: Brinco Argola Dourada" />
              </div>
              <div className="flex w-28 flex-col gap-1">
                <Label htmlFor={fieldId("price")} className="text-xs">Preço (R$)</Label>
                <Input id={fieldId("price")} value={item.price} inputMode="decimal" onChange={(e) => updateItem(item.barcode, { price: e.target.value })} placeholder="59,90" />
              </div>
              <div className="flex min-w-0 flex-[1_1_150px] flex-col gap-1">
                <Label htmlFor={fieldId("category")} className="text-xs">Categoria</Label>
                <Input id={fieldId("category")} value={item.category} maxLength={40} list="store-categories" onChange={(e) => updateItem(item.barcode, { category: e.target.value })} />
              </div>
              <div className="flex w-20 flex-col gap-1">
                <Label htmlFor={fieldId("size")} className="text-xs">Tam.</Label>
                <Input id={fieldId("size")} value={item.size} maxLength={20} onChange={(e) => updateItem(item.barcode, { size: e.target.value.toUpperCase() })} placeholder="—" />
              </div>
              <div className="flex w-20 flex-col gap-1">
                <Label htmlFor={fieldId("quantity")} className="text-xs">Qtd.</Label>
                <Input
                  id={fieldId("quantity")}
                  type="number"
                  min={1}
                  max={MAX_QUANTITY}
                  value={item.quantity}
                  onChange={(e) => updateItem(item.barcode, { quantity: Math.max(1, Math.min(MAX_QUANTITY, Number(e.target.value) || 1)) })}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </li>
    );
  };

  const total = readyItems.length + stockAdditions.length;
  const counters = [
    { label: "Etiquetas", value: unitCount },
    { label: "Novos", value: newItems.length },
    { label: "Já cadastrados", value: existingItems.length },
  ];

  return (
    <div className="flex flex-wrap items-start gap-6">
      <datalist id="store-categories">
        {categories.map((c) => <option key={c} value={c} />)}
      </datalist>

      <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:sticky lg:top-6">
        {bags.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bag">Sacola (fornecedor)</Label>
            <NativeSelect id="bag" value={bagId} onChange={(e) => setBagId(e.target.value)} className="w-full">
              {bags.map((bag) => <option key={bag.id} value={bag.id}>{bag.label}</option>)}
            </NativeSelect>
          </div>
        )}
        <BarcodeReader className="h-64" onScan={scan} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scan(typed);
            setTyped("");
          }}
          className="flex gap-2"
        >
          <Label htmlFor="manual-barcode" className="sr-only">Código de barras</Label>
          <Input id="manual-barcode" value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="Digite ou use o leitor USB" className="h-12" />
          <Button className="h-12">
            <ScanBarcode /> Bipar
          </Button>
        </form>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Valores para os próximos</CardTitle>
            <CardDescription>Cada etiqueta nova já entra com esses valores.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex gap-2">
              <div className="flex w-32 flex-col gap-1">
                <Label htmlFor="default-price" className="text-xs">Preço (R$)</Label>
                <Input id="default-price" value={defaultPrice} inputMode="decimal" onChange={(e) => setDefaultPrice(e.target.value)} placeholder="59,90" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="default-category" className="text-xs">Categoria</Label>
                <Input id="default-category" value={defaultCategory} list="store-categories" maxLength={40} onChange={(e) => setDefaultCategory(e.target.value)} />
              </div>
            </div>
            {newItems.length > 0 && (
              <Button type="button" variant="link" className="h-auto self-start p-0 normal-case" onClick={applyDefaultsToAll}>
                Aplicar a todos da lista (preço só onde estiver vazio)
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="flex min-w-0 flex-[2_1_480px] flex-col gap-5">
        <div className="grid grid-cols-3 gap-2">
          {counters.map((counter) => (
            <Card key={counter.label} size="sm">
              <CardContent className="flex flex-col">
                <span className="text-xs font-semibold text-muted-foreground">{counter.label}</span>
                <span className="font-heading text-3xl font-bold tracking-tight">{counter.value}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {result && (
          <Alert variant={result.success ? "default" : "destructive"} className={result.success ? "border-emerald-600 bg-emerald-50 text-emerald-900" : ""}>
            {result.success && <Check />}
            <AlertDescription className="text-current">
              <span>
                {result.text}{" "}
                {result.success && (
                  <Link href={`/painel/sacola${bagId ? `?sacola=${bagId}` : ""}`} className="font-semibold underline">Ver na sacola</Link>
                )}
              </span>
            </AlertDescription>
          </Alert>
        )}

        {items.length === 0 ? (
          <Card className="border-dashed text-center ring-0 outline-1 outline-dashed outline-border">
            <CardContent className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              <ScanBarcode className="size-8" />
              <p>Abra a câmera e bipe a primeira etiqueta.</p>
              <p className="text-sm">Dica: mesmo nome, preço e categoria com tamanhos diferentes viram <strong>um produto só</strong> com vários tamanhos.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {newItems.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold">Novos · complete nome e preço</h2>
                  <Badge variant="secondary">{readyItems.length} de {newItems.length} prontos</Badge>
                </div>
                <ul className="flex flex-col gap-2">{newItems.map((item, index) => newItemRow(item, index, newItems))}</ul>
              </div>
            )}

            {existingItems.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-base font-semibold">Já cadastrados · somar ao estoque</h2>
                <ul className="flex flex-col gap-1.5">
                  {existingItems.map((item) => {
                    const existing = existingOf(item)!;
                    return (
                      <li key={item.barcode}>
                        <Card size="sm">
                          <CardContent className="flex items-center gap-3 text-sm">
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate font-semibold">{withSize(existing.name, existing.size)}</span>
                              {existing.bagOpen ? (
                                <span className="text-xs text-muted-foreground">Estoque {existing.stock} → <strong className="text-foreground">{existing.stock + item.quantity}</strong></span>
                              ) : (
                                <span className="text-xs font-semibold text-amber-700">
                                  Está na sacola fechada “{existing.bagName}”. Não entra nesta sacola: use outra etiqueta ou cadastre à parte.
                                </span>
                              )}
                            </span>
                            <Badge>+{item.quantity}</Badge>
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Tirar ${item.barcode} da lista`} onClick={() => removeItem(item.barcode)}>
                              <X />
                            </Button>
                          </CardContent>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {pendingCount > 0 && <p className="text-sm text-muted-foreground">Conferindo {pendingCount} {pendingCount === 1 ? "código" : "códigos"}…</p>}

            <Card className="sticky bottom-24 z-10 shadow-lg ring-foreground lg:bottom-4">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Checkbox id="batch-visible" checked={visible} onCheckedChange={(v) => setVisible(v === true)} />
                  <Label htmlFor="batch-visible" className="font-normal">Mostrar os novos na vitrine (dá para pôr fotos depois)</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="lg" className="flex-1" onClick={save} disabled={saving || pendingCount > 0 || total === 0}>
                    <Check />
                    {saving ? "Salvando…" : `Salvar ${total} ${total === 1 ? "item" : "itens"}`}
                  </Button>
                  <Button type="button" size="lg" variant="outline" onClick={() => window.confirm("Apagar a lista bipada? O que já foi salvo continua salvo.") && setItems([])}>
                    Limpar lista
                  </Button>
                </div>
                {newItems.length > readyItems.length && (
                  <span className="text-xs text-muted-foreground">
                    {newItems.length - readyItems.length} sem nome ou preço {newItems.length - readyItems.length === 1 ? "fica" : "ficam"} na lista para depois.
                  </span>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
