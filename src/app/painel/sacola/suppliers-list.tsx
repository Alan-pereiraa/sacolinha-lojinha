"use client";

import { useActionState } from "react";
import type { Supplier } from "@/lib/types";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { saveSupplierAction } from "./actions";

function SupplierRow({ supplier }: { supplier: Supplier }) {
  const [state, action, pending] = useActionState(saveSupplierAction, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
      <input type="hidden" name="id" value={supplier.id} />
      <div className="flex flex-[2_1_180px] flex-col gap-1.5">
        <label htmlFor={`supplier-name-${supplier.id}`} className="text-[13px] font-semibold">Nome</label>
        <Input id={`supplier-name-${supplier.id}`} name="name" defaultValue={supplier.name} maxLength={60} required className="h-11" />
      </div>
      <div className="flex w-28 flex-col gap-1.5">
        <label htmlFor={`supplier-rate-${supplier.id}`} className="text-[13px] font-semibold">Lucro (%)</label>
        <Input id={`supplier-rate-${supplier.id}`} name="commissionRate" type="number" min={0} max={100} step="0.5" defaultValue={supplier.commissionRate} className="h-11" />
      </div>
      <div className="flex w-28 flex-col gap-1.5">
        <label htmlFor={`supplier-term-${supplier.id}`} className="text-[13px] font-semibold">Prazo (dias)</label>
        <Input id={`supplier-term-${supplier.id}`} name="defaultTermDays" type="number" min={7} max={180} defaultValue={supplier.defaultTermDays} className="h-11" />
      </div>
      <Button variant="outline" disabled={pending} className="h-11">{pending ? "Salvando…" : "Salvar"}</Button>
      {(state?.error || state?.ok) && (
        <Notice kind={state.error ? "error" : "success"} className="w-full">{state.error ?? state.ok}</Notice>
      )}
    </form>
  );
}

export function SuppliersList({ suppliers }: { suppliers: Supplier[] }) {
  if (suppliers.length === 0) return null;
  return (
    <details className="panel">
      <summary className="cursor-pointer font-bold">Empresas que te passam sacola ({suppliers.length})</summary>
      <p className="mt-2 text-[13px] text-muted-foreground">O lucro e o prazo daqui viram o padrão quando você abre uma sacola nova da empresa.</p>
      <div className="mt-4 flex flex-col gap-3">
        {suppliers.map((supplier) => <SupplierRow key={supplier.id} supplier={supplier} />)}
      </div>
    </details>
  );
}
