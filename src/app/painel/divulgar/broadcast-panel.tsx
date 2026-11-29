"use client";

import { useEffect, useState, useTransition } from "react";
import type { Product } from "@/lib/types";
import type { ConnectionState, WhatsappGroup } from "@/lib/whatsapp/evolution";
import { productCaption } from "@/lib/domain/broadcast";
import { shortDate } from "@/lib/domain/format";
import { thumbnailUrl } from "@/lib/domain/photos";
import { ProductPhoto } from "@/components/product-photo";
import { CheckIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { broadcastAction, chooseGroupAction, connectWhatsappAction, connectionStateAction, disconnectWhatsappAction, listGroupsAction } from "./actions";

const CONNECTION_POLL_MS = 3000;
const PRESELECTED_PRODUCTS = 8;

export function BroadcastPanel({
  storeName,
  storeSlug,
  siteUrl,
  hasInstance,
  group,
  products,
}: {
  storeName: string;
  storeSlug: string;
  siteUrl: string;
  hasInstance: boolean;
  group: { id: string; name: string } | null;
  products: Product[];
}) {
  const [state, setState] = useState<ConnectionState | "loading">(hasInstance ? "loading" : "close");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [groups, setGroups] = useState<WhatsappGroup[] | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(products.filter((p) => !p.broadcastAt).slice(0, PRESELECTED_PRODUCTS).map((p) => p.id));
  const [openingMessage, setOpeningMessage] = useState(`Olá, pessoal! Chegou novidade na ${storeName}. Confira:`);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!hasInstance && !qrCode) return;
    let active = true;
    const check = async () => {
      const current = await connectionStateAction();
      if (!active) return;
      setState(current);
      if (current === "open") setQrCode(null);
    };
    check();
    const timer = qrCode ? setInterval(check, CONNECTION_POLL_MS) : undefined;
    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, [hasInstance, qrCode]);

  const connect = () =>
    startTransition(async () => {
      setError("");
      const result = await connectWhatsappAction();
      if (result.error) return setError(result.error);
      if (result.state) setState(result.state);
      setQrCode(result.qrCode ?? null);
    });

  const loadGroups = () =>
    startTransition(async () => {
      const result = await listGroupsAction();
      if ("error" in result && result.error) setError(result.error);
      else setGroups(result.groups ?? []);
    });

  const send = () =>
    startTransition(async () => {
      setError("");
      setSuccess("");
      const result = await broadcastAction(selectedIds, openingMessage);
      if (result.error) setError(result.error);
      if (result.ok) {
        setSuccess(result.ok);
        setSelectedIds([]);
      }
    });

  const connected = state === "open";
  const previewProduct = products.find((p) => selectedIds.includes(p.id));
  const stateLabel = state === "loading" ? "Verificando…" : connected ? "Conectado" : state === "connecting" ? "Aguardando leitura" : "Desconectado";

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
        {error && <Notice kind="error">{error}</Notice>}
        {success && <Notice kind="success">{success}</Notice>}

        <section className="panel flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">1 · Conectar seu WhatsApp</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${connected ? "bg-primary text-white" : "bg-muted text-primary"}`}>{stateLabel}</span>
          </div>
          {!connected && !qrCode && (
            <>
              <p className="text-sm text-muted-foreground">
                Funciona como o WhatsApp Web: você lê um QR code com o celular. Recomendo usar o número da loja, não o pessoal.
              </p>
              <Button onClick={connect} disabled={pending} className="self-start">
                {pending ? "Gerando QR code…" : "Gerar QR code"}
              </Button>
            </>
          )}
          {qrCode && !connected && (
            <div className="flex flex-wrap items-center gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrCode} alt="QR code para conectar o WhatsApp" className="size-56 rounded-md border border-border bg-card p-2" />
              <ol className="flex max-w-xs list-decimal flex-col gap-1.5 pl-5 text-sm">
                <li>Abra o WhatsApp no celular</li>
                <li>Toque em <strong>Aparelhos conectados</strong></li>
                <li>Toque em <strong>Conectar um aparelho</strong> e aponte para o código</li>
                <li className="list-none pt-2 text-muted-foreground">O código expira rápido. <button onClick={connect} className="font-bold text-primary underline">Gerar outro</button></li>
              </ol>
            </div>
          )}
          {connected && (
            <button
              onClick={() => startTransition(async () => { await disconnectWhatsappAction(); setState("close"); setGroups(null); })}
              className="self-start text-sm font-semibold text-muted-foreground underline"
            >
              Desconectar este número
            </button>
          )}
        </section>

        <section className={`panel flex flex-col gap-3 ${connected ? "" : "opacity-50"}`}>
          <h2 className="font-bold">2 · Grupo das clientes</h2>
          {group && !groups && (
            <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3">
              <span className="flex items-center gap-2 font-semibold"><CheckIcon size={18} className="text-primary" /> {group.name}</span>
              <button onClick={loadGroups} disabled={!connected || pending} className="text-sm font-bold text-primary">Trocar</button>
            </div>
          )}
          {!group && !groups && (
            <Button variant="outline" onClick={loadGroups} disabled={!connected || pending} className="self-start">
              {pending ? "Buscando…" : "Escolher grupo"}
            </Button>
          )}
          {groups && (
            <ul className="flex max-h-72 flex-col overflow-y-auto">
              {groups.length === 0 && <li className="text-sm text-muted-foreground">Nenhum grupo encontrado neste número.</li>}
              {groups.map((g) => (
                <li key={g.id}>
                  <button
                    onClick={() => startTransition(async () => { await chooseGroupAction(g.id, g.subject); setGroups(null); })}
                    className="flex w-full items-center justify-between border-t border-border py-3 text-left first:border-0 hover:text-primary"
                  >
                    <span className="font-semibold">{g.subject}</span>
                    {g.size ? <span className="text-xs text-muted-foreground">{g.size} pessoas</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`panel flex flex-col gap-3 ${connected && group ? "" : "opacity-50"}`}>
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold">3 · O que enviar</h2>
            <span className="text-sm text-muted-foreground">{selectedIds.length} selecionadas</span>
          </div>
          <Label htmlFor="opening-message">Mensagem de abertura (opcional)</Label>
          <Textarea id="opening-message" rows={2} value={openingMessage} onChange={(e) => setOpeningMessage(e.target.value)} />
          {products.length === 0 && <p className="text-sm text-muted-foreground">Cadastre produtos com estoque para divulgar.</p>}
          <ul className="flex flex-col">
            {products.map((product) => {
              const selected = selectedIds.includes(product.id);
              return (
                <li key={product.id} className="border-t border-border first:border-0">
                  <label className="flex cursor-pointer items-center gap-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => setSelectedIds((ids) => (selected ? ids.filter((id) => id !== product.id) : [...ids, product.id]))}
                      className="size-5 accent-primary"
                    />
                    <ProductPhoto photo={thumbnailUrl(product.photos[0])} category={product.category} alt="" className="h-14 w-11 shrink-0 rounded-sm" illustrationSize={30} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{product.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {product.broadcastAt ? `Já enviada em ${shortDate(product.broadcastAt)}` : "Ainda não divulgada"}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:sticky lg:top-6">
        <section className="flex flex-col gap-3 rounded-md bg-[#E7DDD3] p-5">
          <span className="text-xs font-bold text-[#5C4A3D]">Prévia no grupo</span>
          {previewProduct ? (
            <div className="flex max-w-[300px] flex-col gap-2 self-end rounded-md rounded-tr-sm bg-[#D9FDD3] p-1.5 text-[14px] text-[#111B21] shadow-sm">
              <ProductPhoto photo={previewProduct.photos[0]} category={previewProduct.category} alt="" className="aspect-square w-full rounded-xl" illustrationSize={90} />
              <p className="px-1.5 pb-1 whitespace-pre-line">{productCaption(previewProduct, storeName, `${siteUrl}/${storeSlug}/p/…`).replace(/\*/g, "")}</p>
            </div>
          ) : (
            <p className="text-sm text-[#5C4A3D]">Escolha um produto para ver como fica.</p>
          )}
        </section>
        <Button onClick={send} disabled={!connected || !group || selectedIds.length === 0 || pending} className="h-14 text-base">
          {pending ? "Enviando… (leva alguns segundos por produto)" : `Enviar ${selectedIds.length} para o grupo`}
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Os produtos vão um por vez, com intervalo, para parecer envio normal. Evite mandar muitas vezes por dia: a conexão não é oficial do WhatsApp e excesso pode bloquear o número.
        </p>
      </aside>
    </div>
  );
}
