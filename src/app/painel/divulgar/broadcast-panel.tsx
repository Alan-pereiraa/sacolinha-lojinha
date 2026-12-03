"use client";

import { useEffect, useState, useTransition } from "react";
import type { Product } from "@/lib/types";
import type { ConnectionState, WhatsappGroup } from "@/lib/whatsapp";
import { durationLabel, estimatedBroadcastSeconds, MAX_PRODUCTS_PER_BROADCAST } from "@/lib/domain/broadcast";
import { thumbnailUrl } from "@/lib/domain/photos";
import { ProductPhoto } from "@/components/product-photo";
import { CheckIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { broadcastAction, chooseGroupAction, connectWhatsappAction, connectionStateAction, disconnectWhatsappAction, listGroupsAction } from "./actions";
import { ChatPreview } from "./chat-preview";
import { ConnectionCard } from "./connection-card";
import { ProductPicker } from "./product-picker";

const CONNECTION_POLL_MS = 3000;
const PRESELECTED_PRODUCTS = 8;

export function BroadcastPanel({
  storeName,
  storeSlug,
  siteUrl,
  hasInstance,
  group: savedGroup,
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
  const [group, setGroup] = useState(savedGroup);
  const [groups, setGroups] = useState<WhatsappGroup[] | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(
    products
      .filter((p) => !p.broadcastAt)
      .slice(0, Math.min(PRESELECTED_PRODUCTS, MAX_PRODUCTS_PER_BROADCAST))
      .map((p) => p.id),
  );
  const [openingMessage, setOpeningMessage] = useState(`Olá, pessoal! Chegou novidade na ${storeName}. Confira:`);
  const [pending, startTransition] = useTransition();

  const connected = state === "open";
  const ready = connected && Boolean(group);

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

  useEffect(() => {
    if (!connected || group || groups) return;
    let active = true;
    listGroupsAction().then((result) => {
      if (!active) return;
      if ("error" in result && result.error) setError(result.error);
      else setGroups(result.groups ?? []);
    });
    return () => {
      active = false;
    };
  }, [connected, group, groups]);

  const run = (task: () => Promise<void>) =>
    startTransition(async () => {
      setError("");
      setSuccess("");
      await task();
    });

  const connect = () =>
    run(async () => {
      const result = await connectWhatsappAction();
      if (result.error) return setError(result.error);
      if (result.state) setState(result.state);
      setQrCode(result.qrCode ?? null);
    });

  const showGroups = () =>
    run(async () => {
      const result = await listGroupsAction();
      if ("error" in result && result.error) setError(result.error);
      else setGroups(result.groups ?? []);
    });

  const chooseGroup = (chosen: WhatsappGroup) =>
    run(async () => {
      await chooseGroupAction(chosen.id, chosen.subject);
      setGroup({ id: chosen.id, name: chosen.subject });
      setGroups(null);
    });

  const disconnect = () =>
    run(async () => {
      await disconnectWhatsappAction();
      setState("close");
      setGroup(null);
      setGroups(null);
    });

  const send = () =>
    run(async () => {
      const result = await broadcastAction(selectedIds, openingMessage);
      if (result.error) setError(result.error);
      if (result.ok) {
        setSuccess(result.ok);
        setSelectedIds([]);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  const toggle = (productId: string) =>
    setSelectedIds((ids) => (ids.includes(productId) ? ids.filter((id) => id !== productId) : ids.length < MAX_PRODUCTS_PER_BROADCAST ? [...ids, productId] : ids));

  const selectedProducts = selectedIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
  const step = !connected ? 1 : !group ? 2 : 3;

  return (
    <div className="flex flex-col gap-6">
      <Stepper current={step} />
      {error && <Notice kind="error">{error}</Notice>}
      {success && <Notice kind="success">{success}</Notice>}

      <div className="flex flex-wrap items-start gap-x-8 gap-y-6">
        <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-8">
          <ConnectionCard
            state={state}
            qrCode={qrCode}
            group={group}
            groups={groups}
            pending={pending}
            onConnect={connect}
            onDisconnect={disconnect}
            onShowGroups={showGroups}
            onChooseGroup={chooseGroup}
          />
          <ProductPicker
            products={products}
            selectedIds={selectedIds}
            maxSelected={MAX_PRODUCTS_PER_BROADCAST}
            disabled={!ready}
            onToggle={toggle}
            onClear={() => setSelectedIds([])}
          />
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:sticky lg:top-6">
          <SendBar
            products={selectedProducts}
            seconds={estimatedBroadcastSeconds(selectedProducts.length, Boolean(openingMessage.trim()))}
            groupName={group?.name ?? null}
            ready={ready}
            disabled={!ready || selectedProducts.length === 0 || pending}
            sending={pending}
            onSend={send}
          />
          <ChatPreview
            groupName={group?.name ?? null}
            storeName={storeName}
            productLink={`${siteUrl}/${storeSlug}/p/…`}
            products={selectedProducts}
            openingMessage={openingMessage}
            onOpeningMessageChange={setOpeningMessage}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            As peças vão uma por vez, com intervalo, para parecer envio normal. Evite mandar muitas vezes por dia: a conexão não é oficial do WhatsApp e o excesso pode
            bloquear o número.
          </p>
          {ready && <div aria-hidden className="h-20 lg:hidden" />}
        </aside>
      </div>
    </div>
  );
}

function Stepper({ current }: { current: number }) {
  const steps = ["Conectar", "Grupo", "Peças"];
  return (
    <ol className="flex items-center gap-2" aria-label="Etapas">
      {steps.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li key={label} className={`flex items-center gap-2 ${number < steps.length ? "flex-1" : ""}`} aria-current={active ? "step" : undefined}>
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                done ? "bg-primary text-primary-foreground" : active ? "bg-card text-primary ring-2 ring-primary" : "bg-muted text-muted-foreground"
              }`}
            >
              {done ? <CheckIcon size={14} /> : number}
            </span>
            <span className={`text-sm font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
            {number < steps.length && <span className={`h-0.5 min-w-4 flex-1 rounded-full ${done ? "bg-primary" : "bg-border"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function SendBar({
  products,
  seconds,
  groupName,
  ready,
  disabled,
  sending,
  onSend,
}: {
  products: Product[];
  seconds: number;
  groupName: string | null;
  ready: boolean;
  disabled: boolean;
  sending: boolean;
  onSend: () => void;
}) {
  const count = products.length;
  const summary = count === 0 ? "Nenhuma peça escolhida" : `${count} ${count === 1 ? "peça" : "peças"} · ≈ ${durationLabel(seconds)}`;
  return (
    <div className={`fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),12px)+68px)] z-20 px-3 lg:static lg:block lg:px-0 ${ready ? "" : "hidden"}`}>
      <div className="mx-auto flex max-w-[560px] items-center gap-3 rounded-2xl bg-ink p-2 pl-3 text-white shadow-2xl shadow-ink/30 lg:max-w-none">
        <span className="flex shrink-0 -space-x-2.5">
          {products.slice(0, 3).map((product) => (
            <ProductPhoto
              key={product.id}
              photo={thumbnailUrl(product.photos[0])}
              category={product.category}
              alt=""
              className="size-9 rounded-full ring-2 ring-ink"
              illustrationSize={18}
            />
          ))}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold">{sending ? "Enviando…" : summary}</span>
          <span className="truncate text-xs text-white/60">{groupName ? `para ${groupName}` : "escolha o grupo"}</span>
        </span>
        <Button onClick={onSend} disabled={disabled} className="h-11 shrink-0 rounded-xl px-5 text-base">
          {sending ? "Aguarde" : "Enviar"}
        </Button>
      </div>
    </div>
  );
}
