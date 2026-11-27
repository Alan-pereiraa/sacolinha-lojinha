"use client";

import { useState, useTransition } from "react";
import { brl } from "@/lib/formatar";
import type { StatusParcela } from "@/lib/cobranca";
import { IconeChat, IconeCheck } from "@/components/icones";
import { cobrarAgora, desfazerRecebimento, mudarVencimento, receberParcela } from "../actions";
import { Input } from "@/components/ui/input";
import { Aviso } from "@/components/aviso";
import { Button } from "@/components/ui/button";

const ROTULO: Record<StatusParcela, { texto: string; classe: string }> = {
  paga: { texto: "Recebida", classe: "bg-muted text-primary" },
  atrasada: { texto: "Atrasada", classe: "bg-[#FFF1D6] text-[#9A3412]" },
  hoje: { texto: "Vence hoje", classe: "bg-primary text-white" },
  proxima: { texto: "Vence logo", classe: "bg-border text-foreground" },
  futura: { texto: "A vencer", classe: "bg-background text-muted-foreground" },
};

const br = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;

export function AcoesParcela({
  parcela,
  status,
  linkWhats,
  podeEnviarDireto,
  hoje,
}: {
  parcela: { id: string; numero: number; total: number; valor: number; venceEm: string; pagoEm: string | null; lembretes: number; ultimoLembrete: string | null };
  status: StatusParcela;
  linkWhats: string | null;
  podeEnviarDireto: boolean;
  hoje: string;
}) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [editando, setEditando] = useState(false);
  const [novaData, setNovaData] = useState(parcela.venceEm);
  const r = ROTULO[status];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="font-semibold">{parcela.total > 1 ? `Parcela ${parcela.numero}/${parcela.total}` : "Parcela única"}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${r.classe}`}>{r.texto}</span>
        <span className="ml-auto font-bold">{brl(parcela.valor)}</span>
      </div>
      <p className="text-[13px] text-muted-foreground">
        {parcela.pagoEm
          ? `Recebida em ${br(parcela.pagoEm.slice(0, 10))}`
          : `${status === "atrasada" ? "Venceu" : "Vence"} em ${br(parcela.venceEm)}`}
        {parcela.lembretes > 0 && !parcela.pagoEm && ` · ${parcela.lembretes} ${parcela.lembretes === 1 ? "lembrete enviado" : "lembretes enviados"}${parcela.ultimoLembrete ? `, último em ${br(parcela.ultimoLembrete)}` : ""}`}
      </p>

      {parcela.pagoEm ? (
        <button
          disabled={pendente}
          onClick={() => iniciar(async () => { await desfazerRecebimento(parcela.id); })}
          className="self-start text-[13px] font-semibold text-muted-foreground underline"
        >
          Desfazer recebimento
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={pendente}
            onClick={() => iniciar(async () => { await receberParcela(parcela.id); })}
            size="sm" className="h-10 px-4"
          >
            <IconeCheck tamanho={16} /> Recebi
          </Button>
          {podeEnviarDireto && (
            <Button
              disabled={pendente}
              onClick={() =>
                iniciar(async () => {
                  const r2 = await cobrarAgora(parcela.id);
                  setAviso(r2.erro ? { ok: false, texto: r2.erro } : { ok: true, texto: r2.ok ?? "Enviado!" });
                })
              }
              variant="secondary" size="sm" className="h-10 px-4"
            >
              <IconeChat tamanho={16} /> {pendente ? "Enviando…" : "Cobrar agora"}
            </Button>
          )}
          {linkWhats && (
            <Button asChild variant="outline" size="sm" className="h-10 border-border px-4"><a href={linkWhats} target="_blank" rel="noopener">
              Abrir no WhatsApp
            </a></Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setEditando((e) => !e)} className="h-10 px-3 text-muted-foreground">
            Mudar data
          </Button>
        </div>
      )}

      {editando && !parcela.pagoEm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            iniciar(async () => {
              const r2 = await mudarVencimento(parcela.id, novaData);
              if (r2.erro) setAviso({ ok: false, texto: r2.erro });
              else setEditando(false);
            });
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <label htmlFor={`venc-${parcela.id}`} className="text-sm">Novo vencimento</label>
          <Input id={`venc-${parcela.id}`} type="date" min={hoje} value={novaData} onChange={(e) => setNovaData(e.target.value)} className="h-10 w-auto px-3" />
          <Button size="sm" disabled={pendente} className="h-10 px-4">Salvar</Button>
        </form>
      )}

      {aviso && (
        <Aviso tipo={aviso.ok ? "ok" : "erro"}>
          {aviso.texto}
        </Aviso>
      )}
    </div>
  );
}
