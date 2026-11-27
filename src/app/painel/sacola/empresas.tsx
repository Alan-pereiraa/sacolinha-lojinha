"use client";

import { useActionState } from "react";
import { salvarEmpresa } from "../actions";
import type { Fornecedora } from "@/lib/tipos";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";

function LinhaEmpresa({ empresa }: { empresa: Fornecedora }) {
  const [estado, acao, salvando] = useActionState(salvarEmpresa, undefined);
  return (
    <form action={acao} className="flex flex-wrap items-end gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
      <input type="hidden" name="id" value={empresa.id} />
      <div className="flex flex-[2_1_180px] flex-col gap-1.5">
        <label htmlFor={`emp-n-${empresa.id}`} className="text-[13px] font-semibold">Nome</label>
        <Input id={`emp-n-${empresa.id}`} name="nome" defaultValue={empresa.nome} maxLength={60} required className="h-11" />
      </div>
      <div className="flex w-28 flex-col gap-1.5">
        <label htmlFor={`emp-p-${empresa.id}`} className="text-[13px] font-semibold">Lucro (%)</label>
        <Input id={`emp-p-${empresa.id}`} name="percentual_lucro" type="number" min={0} max={100} step="0.5" defaultValue={Number(empresa.percentual_lucro)} className="h-11" />
      </div>
      <div className="flex w-28 flex-col gap-1.5">
        <label htmlFor={`emp-d-${empresa.id}`} className="text-[13px] font-semibold">Prazo (dias)</label>
        <Input id={`emp-d-${empresa.id}`} name="prazo_dias" type="number" min={7} max={180} defaultValue={empresa.prazo_dias} className="h-11" />
      </div>
      <Button variant="outline" disabled={salvando} className="h-11">{salvando ? "Salvando…" : "Salvar"}</Button>
      {(estado?.erro || estado?.ok) && (
        <Aviso tipo={estado.erro ? "erro" : "ok"} className="w-full">{estado.erro ?? estado.ok}</Aviso>
      )}
    </form>
  );
}

export function Empresas({ empresas }: { empresas: Fornecedora[] }) {
  if (empresas.length === 0) return null;
  return (
    <details className="cartao">
      <summary className="cursor-pointer font-bold">Empresas que te passam sacola ({empresas.length})</summary>
      <p className="mt-2 text-[13px] text-muted-foreground">O lucro e o prazo daqui viram o padrão quando você abre uma sacola nova da empresa.</p>
      <div className="mt-4 flex flex-col gap-3">
        {empresas.map((e) => <LinhaEmpresa key={e.id} empresa={e} />)}
      </div>
    </details>
  );
}
