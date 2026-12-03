"use client";

import type { ConnectionState, WhatsappGroup } from "@/lib/whatsapp";
import { ChatIcon, CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type Group = { id: string; name: string };

export function ConnectionCard({
  state,
  qrCode,
  group,
  groups,
  pending,
  onConnect,
  onDisconnect,
  onShowGroups,
  onChooseGroup,
}: {
  state: ConnectionState | "loading";
  qrCode: string | null;
  group: Group | null;
  groups: WhatsappGroup[] | null;
  pending: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onShowGroups: () => void;
  onChooseGroup: (group: WhatsappGroup) => void;
}) {
  if (state === "loading") return <LoadingCard />;
  if (state !== "open" && qrCode) return <QrCodeCard qrCode={qrCode} pending={pending} onConnect={onConnect} />;
  if (state !== "open") return <ConnectInvite pending={pending} onConnect={onConnect} />;

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[#25D366]/15 text-[#128C7E]">
          <ChatIcon size={20} />
          <span className="absolute -right-0.5 -bottom-0.5 flex size-3.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#25D366] opacity-60" />
            <span className="relative inline-flex size-3.5 rounded-full border-2 border-card bg-[#25D366]" />
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-bold">WhatsApp conectado</span>
          <span className="text-xs text-muted-foreground">Mensagens saem do número da loja</span>
        </span>
        <button onClick={onDisconnect} disabled={pending} className="text-xs font-semibold text-muted-foreground underline underline-offset-2">
          Desconectar
        </button>
      </div>

      {groups ? (
        <GroupList groups={groups} currentId={group?.id ?? null} pending={pending} onChoose={onChooseGroup} />
      ) : group ? (
        <div className="flex items-center gap-3 px-4 py-3.5">
          <GroupAvatar name={group.name} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Enviando para</span>
            <span className="truncate font-bold">{group.name}</span>
          </span>
          <Button variant="outline" size="sm" onClick={onShowGroups} disabled={pending}>
            Trocar
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <span className="text-sm text-muted-foreground">{pending ? "Buscando seus grupos…" : "Escolha o grupo das clientes."}</span>
          {!pending && (
            <Button variant="outline" size="sm" onClick={onShowGroups}>
              Ver grupos
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function LoadingCard() {
  return (
    <section className="flex items-center gap-3 rounded-2xl bg-card px-4 py-4 ring-1 ring-foreground/10" aria-busy="true">
      <span className="size-10 animate-pulse rounded-full bg-muted" />
      <span className="flex flex-1 flex-col gap-2">
        <span className="h-3 w-40 animate-pulse rounded bg-muted" />
        <span className="h-3 w-24 animate-pulse rounded bg-muted" />
      </span>
      <span className="sr-only">Verificando a conexão do WhatsApp…</span>
    </section>
  );
}

function ConnectInvite({ pending, onConnect }: { pending: boolean; onConnect: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#0B3D2E] p-5 text-white">
      <span aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full bg-[#25D366]/25 blur-2xl" />
      <span aria-hidden className="absolute -bottom-20 -left-10 size-40 rounded-full bg-primary/40 blur-2xl" />
      <div className="relative flex flex-col gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-[#25D366] text-[#0B3D2E]">
          <ChatIcon size={26} />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="heading text-2xl">Conecte o WhatsApp da loja</h2>
          <p className="text-sm text-white/75">
            É como abrir o WhatsApp Web: você lê um QR code com o celular e as novidades passam a sair direto do seu número.
          </p>
        </div>
        <Button onClick={onConnect} disabled={pending} className="h-12 bg-[#25D366] text-base text-[#0B3D2E] hover:bg-[#25D366]/90">
          {pending ? "Gerando QR code…" : "Gerar QR code"}
        </Button>
        <p className="text-xs text-white/60">Dica: use o número da loja, não o pessoal.</p>
      </div>
    </section>
  );
}

function QrCodeCard({ qrCode, pending, onConnect }: { qrCode: string; pending: boolean; onConnect: () => void }) {
  const steps = [
    <>Abra o WhatsApp no celular</>,
    <>
      Toque em <strong>Aparelhos conectados</strong>
    </>,
    <>
      Toque em <strong>Conectar um aparelho</strong> e aponte para o código
    </>,
  ];
  return (
    <section className="flex flex-col items-center gap-5 rounded-2xl bg-card p-5 ring-1 ring-foreground/10 sm:flex-row sm:items-start">
      <div className="relative shrink-0 p-3">
        {["top-0 left-0 border-t-4 border-l-4", "top-0 right-0 border-t-4 border-r-4", "bottom-0 left-0 border-b-4 border-l-4", "bottom-0 right-0 border-b-4 border-r-4"].map((corner) => (
          <span key={corner} aria-hidden className={`absolute size-7 rounded-[6px] border-[#25D366] ${corner}`} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrCode} alt="QR code para conectar o WhatsApp" className="size-56 rounded-lg bg-white" />
      </div>
      <div className="flex flex-col gap-3">
        <span className="flex items-center gap-2 text-sm font-bold text-[#128C7E]">
          <span className="size-2 animate-pulse rounded-full bg-[#25D366]" /> Aguardando a leitura
        </span>
        <ol className="flex flex-col gap-2.5">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start gap-3 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-primary">{index + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">
          O código expira rápido.{" "}
          <button onClick={onConnect} disabled={pending} className="font-bold text-primary underline underline-offset-2">
            Gerar outro
          </button>
        </p>
      </div>
    </section>
  );
}

function GroupList({ groups, currentId, pending, onChoose }: { groups: WhatsappGroup[]; currentId: string | null; pending: boolean; onChoose: (group: WhatsappGroup) => void }) {
  if (groups.length === 0) return <p className="px-4 py-4 text-sm text-muted-foreground">Nenhum grupo encontrado neste número.</p>;
  return (
    <ul className="flex max-h-80 flex-col overflow-y-auto py-1" aria-label="Seus grupos">
      {groups.map((g) => (
        <li key={g.id}>
          <button onClick={() => onChoose(g)} disabled={pending} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted">
            <GroupAvatar name={g.subject} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{g.subject}</span>
              {g.size ? <span className="text-xs text-muted-foreground">{g.size} participantes</span> : null}
            </span>
            {g.id === currentId && <CheckIcon size={18} className="text-primary" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function GroupAvatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word) && word.length > 2)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  return (
    <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full bg-primary/12 text-sm font-bold text-primary ${className}`}>
      {initials || name.slice(0, 1).toUpperCase()}
    </span>
  );
}
