"use client";

import { useActionState, useState } from "react";
import { abrirSacola } from "../actions";
import type { Fornecedora } from "@/lib/tipos";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function FormNovaSacola({ empresas }: { empresas: Fornecedora[] }) {
  const [estado, acao, enviando] = useActionState(abrirSacola, undefined);
  const [empresaId, setEmpresaId] = useState(empresas[0]?.id ?? "nova");
  const empresa = empresas.find((e) => e.id === empresaId);
  const [dias, setDias] = useState(String(empresa?.prazo_dias ?? 60));
  const [percentual, setPercentual] = useState(String(empresa?.percentual_lucro ?? 30));
  const hoje = new Date();

  function escolher(id: string) {
    setEmpresaId(id);
    const e = empresas.find((x) => x.id === id);
    if (e) {
      setDias(String(e.prazo_dias));
      setPercentual(String(e.percentual_lucro));
    }
  }

  const prazos = ["30", "45", "60", "90"];
  if (!prazos.includes(dias)) prazos.push(dias);

  return (
    <form action={acao} className="cartao flex max-w-2xl flex-col gap-4">
      {estado?.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}

      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-2">De qual empresa é a sacola?</legend>
        <input type="hidden" name="fornecedora_id" value={empresaId} />
        <div className="flex flex-wrap gap-2">
          {empresas.map((e) => (
            <button
              key={e.id}
              type="button"
              aria-pressed={e.id === empresaId}
              onClick={() => escolher(e.id)}
              className={`rounded-full border-[1.5px] px-4 py-2.5 text-sm font-bold ${e.id === empresaId ? "border-primary bg-primary text-white" : "border-border bg-card"}`}
            >
              {e.nome}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={empresaId === "nova"}
            onClick={() => escolher("nova")}
            className={`rounded-full border-[1.5px] border-dashed px-4 py-2.5 text-sm font-bold ${empresaId === "nova" ? "border-primary bg-muted text-primary" : "border-border text-primary"}`}
          >
            + Outra empresa
          </button>
        </div>
        {empresaId === "nova" && (
          <div className="mt-2 flex flex-col gap-2">
            <Label htmlFor="nova_empresa">Nome da empresa</Label>
            <Input id="nova_empresa" name="nova_empresa" required maxLength={60} placeholder="Ex.: Bella Modas"  />
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="nome">Nome da sacola</Label>
        <Input id="nome" name="nome" required  defaultValue={`Sacola de ${MESES[hoje.getMonth()]}`} />
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="recebida_em">Recebi em</Label>
          <Input id="recebida_em" name="recebida_em" type="date" required  defaultValue={hoje.toISOString().slice(0, 10)} />
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="dias">Prazo para devolver</Label>
          <NativeSelect id="dias" name="dias" value={dias} onChange={(e) => setDias(e.target.value)} className="w-full">
            {prazos.map((p) => (
              <option key={p} value={p}>{p} dias</option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-2">
          <Label htmlFor="percentual_lucro">Seu lucro (%)</Label>
          <Input
            id="percentual_lucro"
            name="percentual_lucro"
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={percentual}
            onChange={(e) => setPercentual(e.target.value)}
            
          />
        </div>
      </div>
      <Button disabled={enviando} className="self-start">{enviando ? "Abrindo…" : "Abrir sacola"}</Button>
    </form>
  );
}
