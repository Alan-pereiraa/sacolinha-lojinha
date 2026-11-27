"use client";

import { useState } from "react";
import { FotoPeca } from "@/components/peca";
import { IconeChat } from "@/components/icones";
import { linkWhatsApp } from "@/lib/formatar";
import { Button } from "@/components/ui/button";

export function Galeria({ fotos, categoria, nome, formato, mini }: { fotos: string[]; categoria: string; nome: string; formato: string; mini: string }) {
  const [atual, setAtual] = useState(0);
  return (
    <section aria-label="Fotos" className="flex min-w-0 flex-[1_1_460px] gap-4">
      {fotos.length > 1 && (
        <div className="flex flex-col gap-3">
          {fotos.map((f, i) => (
            <button
              key={f}
              aria-label={`Foto ${i + 1}`}
              aria-pressed={i === atual}
              onClick={() => setAtual(i)}
              className={`h-26 w-21 overflow-hidden border-2 ${mini} ${i === atual ? "border-primary" : "border-transparent"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <FotoPeca foto={fotos[atual]} categoria={categoria} alt={nome} className={`aspect-[3/4] max-h-[640px] min-w-0 flex-1 ${formato}`} tamanhoIlustracao={260} />
    </section>
  );
}

export function EscolhaPeca({
  tamanhos,
  whatsapp,
  nome,
  preco,
  caminho,
}: {
  tamanhos: { tamanho: string; disponivel: boolean }[];
  whatsapp: string | null;
  nome: string;
  preco: string;
  caminho: string;
}) {
  const primeiro = tamanhos.find((t) => t.disponivel)?.tamanho ?? null;
  const [tamanho, setTamanho] = useState<string | null>(primeiro);
  const url = typeof window !== "undefined" ? window.location.origin + caminho : caminho;

  const msgQuero = `Oi! Quero ${nome}${tamanho ? `, tamanho ${tamanho}` : ""} (${preco}). ${url}`;
  const msgReserva = `Oi! Pode reservar ${nome}${tamanho ? ` no tamanho ${tamanho}` : ""} para mim? ${url}`;
  const linkQuero = linkWhatsApp(whatsapp, msgQuero);
  const linkReserva = linkWhatsApp(whatsapp, msgReserva);

  return (
    <div className="flex flex-col gap-5">
      {tamanhos.length > 0 && (
      <div className="flex flex-col gap-2.5">
        <span className="font-bold">Tamanho</span>
        <div className="flex flex-wrap gap-2.5">
          {tamanhos.map((t) => (
            <button
              key={t.tamanho}
              disabled={!t.disponivel}
              aria-pressed={t.tamanho === tamanho}
              onClick={() => setTamanho(t.tamanho)}
              className={`h-13 min-w-16 rounded-lg border-[1.5px] px-3 font-bold ${
                !t.disponivel
                  ? "border-border text-muted-foreground line-through"
                  : t.tamanho === tamanho
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-card"
              }`}
            >
              {t.tamanho}
            </button>
          ))}
        </div>
        {tamanhos.some((t) => !t.disponivel) && <span className="text-[13px] text-muted-foreground">Riscado = esgotado</span>}
      </div>
      )}
      {linkQuero && linkReserva && (
        <div className="flex flex-col gap-2.5">
          <Button asChild className="h-15 text-[17px]"><a href={linkQuero} target="_blank" rel="noopener" suppressHydrationWarning>
            <IconeChat /> Quero comprar! Chamar no WhatsApp
          </a></Button>
          <Button asChild variant="secondary" className="h-13"><a href={linkReserva} target="_blank" rel="noopener" suppressHydrationWarning>
            Reservar por 24h
          </a></Button>
        </div>
      )}
    </div>
  );
}
