"use client";

import { useActionState, useState } from "react";
import type { Supplier } from "@/lib/types";
import { BAG_TERM_OPTIONS, DEFAULT_BAG_TERM_DAYS, DEFAULT_COMMISSION_RATE, defaultBagName } from "@/lib/domain/bags";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { openBagAction } from "./actions";

const NEW_SUPPLIER = "new";

export function NewBagForm({ suppliers }: { suppliers: Supplier[] }) {
  const [state, action, pending] = useActionState(openBagAction, undefined);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? NEW_SUPPLIER);
  const initialSupplier = suppliers.find((s) => s.id === supplierId);
  const [termDays, setTermDays] = useState(String(initialSupplier?.defaultTermDays ?? DEFAULT_BAG_TERM_DAYS));
  const [commissionRate, setCommissionRate] = useState(String(initialSupplier?.commissionRate ?? DEFAULT_COMMISSION_RATE));
  const today = new Date();

  function selectSupplier(id: string) {
    setSupplierId(id);
    const supplier = suppliers.find((s) => s.id === id);
    if (supplier) {
      setTermDays(String(supplier.defaultTermDays));
      setCommissionRate(String(supplier.commissionRate));
    }
  }

  const termOptions = BAG_TERM_OPTIONS.includes(termDays) ? BAG_TERM_OPTIONS : [...BAG_TERM_OPTIONS, termDays];

  return (
    <form action={action} className="panel flex max-w-2xl flex-col gap-4">
      {state?.error && <Notice kind="error">{state.error}</Notice>}

      <fieldset className="flex flex-col gap-2">
        <legend className="field-label mb-2">De qual empresa é a sacola?</legend>
        <input type="hidden" name="supplierId" value={supplierId} />
        <div className="flex flex-wrap gap-2">
          {suppliers.map((supplier) => (
            <button
              key={supplier.id}
              type="button"
              aria-pressed={supplier.id === supplierId}
              onClick={() => selectSupplier(supplier.id)}
              className={`rounded-full border-[1.5px] px-4 py-2.5 text-sm font-bold ${supplier.id === supplierId ? "border-primary bg-primary text-white" : "border-border bg-card"}`}
            >
              {supplier.name}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={supplierId === NEW_SUPPLIER}
            onClick={() => selectSupplier(NEW_SUPPLIER)}
            className={`rounded-full border-[1.5px] border-dashed px-4 py-2.5 text-sm font-bold ${supplierId === NEW_SUPPLIER ? "border-primary bg-muted text-primary" : "border-border text-primary"}`}
          >
            + Outra empresa
          </button>
        </div>
        {supplierId === NEW_SUPPLIER && (
          <div className="mt-2 flex flex-col gap-2">
            <Label htmlFor="newSupplierName">Nome da empresa</Label>
            <Input id="newSupplierName" name="newSupplierName" required maxLength={60} placeholder="Ex.: Bella Modas" />
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome da sacola</Label>
        <Input id="name" name="name" required defaultValue={defaultBagName(today)} />
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="receivedOn">Recebi em</Label>
          <Input id="receivedOn" name="receivedOn" type="date" required defaultValue={today.toISOString().slice(0, 10)} />
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="termDays">Prazo para devolver</Label>
          <NativeSelect id="termDays" name="termDays" value={termDays} onChange={(e) => setTermDays(e.target.value)} className="w-full">
            {termOptions.map((days) => (
              <option key={days} value={days}>{days} dias</option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="commissionRate">Seu lucro (%)</Label>
          <Input id="commissionRate" name="commissionRate" type="number" min={0} max={100} step="0.5" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)} />
        </div>
      </div>
      <Button disabled={pending} className="self-start">{pending ? "Abrindo…" : "Abrir sacola"}</Button>
    </form>
  );
}
