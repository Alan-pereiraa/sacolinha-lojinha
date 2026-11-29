"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { checkSlug, signUpAction } from "../actions";
import { slugify } from "@/lib/domain/format";
import { SEGMENTS, SEGMENT_IDS, type SegmentId } from "@/lib/domain/segments";
import { CheckIcon } from "@/components/icons";
import { ConfigWarning } from "@/components/config-warning";
import { Notice } from "@/components/notice";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const STEPS = ["Seus dados", "Sua loja", "Sua sacola"];
const LAST_STEP = STEPS.length - 1;

export function SignUpWizard() {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{ ok: boolean; reason?: string } | null>(null);
  const [segment, setSegment] = useState<SegmentId | "">("");
  const [segmentMissing, setSegmentMissing] = useState(false);
  const fieldsets = useRef<(HTMLFieldSetElement | null)[]>([]);

  const today = new Date().toISOString().slice(0, 10);

  async function validateSlug(value: string) {
    if (!value) return setSlugStatus(null);
    const result = await checkSlug(value);
    setSlug(result.slug);
    setSlugStatus({ ok: result.ok, reason: result.reason });
  }

  function next() {
    const current = fieldsets.current[step];
    const fields = current ? Array.from(current.querySelectorAll<HTMLInputElement>("input, select")) : [];
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return;
      }
    }
    if (step === 1 && slugStatus && !slugStatus.ok) return;
    if (step === 1 && !segment) {
      document.getElementById("segment-title")?.scrollIntoView({ block: "center", behavior: "smooth" });
      setSegmentMissing(true);
      return;
    }
    setStep((s) => Math.min(LAST_STEP, s + 1));
  }

  if (state?.ok) {
    return (
      <div className="flex w-full max-w-lg flex-col gap-4 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-white">
          <CheckIcon size={30} />
        </span>
        <h2 className="heading text-4xl">Confira seu e-mail</h2>
        <p className="text-muted-foreground">{state.ok}</p>
        <Link href="/login" className="font-bold text-primary">Ir para o login</Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex w-full max-w-xl flex-col gap-6">
      <ol className="flex gap-2" aria-label="Passos do cadastro">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-2">
            <span className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />
            <span className={`text-xs font-bold ${i === step ? "text-primary" : "text-muted-foreground"}`}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <ConfigWarning />
      {state?.error && <Notice kind="error">{state.error}</Notice>}

      <fieldset ref={(el) => { fieldsets.current[0] = el; }} className={step === 0 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="heading mb-4 text-4xl">Primeiro, você</legend>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Seu nome</Label>
          <Input id="name" name="name" required minLength={2} placeholder="Como seus clientes te chamam" autoComplete="name" />
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required placeholder="voce@email.com" autoComplete="email" />
          </div>
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input id="whatsapp" name="whatsapp" type="tel" required minLength={10} placeholder="(42) 9 9999-0000" autoComplete="tel" />
          </div>
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">O WhatsApp é por onde as clientes vão te chamar a partir da vitrine.</p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Crie uma senha</Label>
          <Input id="password" name="password" type="password" required minLength={8} placeholder="Mínimo de 8 caracteres" autoComplete="new-password" />
        </div>
      </fieldset>

      <fieldset ref={(el) => { fieldsets.current[1] = el; }} className={step === 1 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="heading mb-4 text-4xl">Agora, a sua loja</legend>
        <div className="flex flex-col gap-2">
          <Label htmlFor="storeName">Nome da loja</Label>
          <Input
            id="storeName"
            name="storeName"
            required
            minLength={2}
            value={storeName}
            onChange={(e) => {
              setStoreName(e.target.value);
              if (!slugEdited) setSlug(slugify(e.target.value));
            }}
            onBlur={() => !slugEdited && validateSlug(slugify(storeName))}
            placeholder="Ex.: Mania Store"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="storeSlug">Endereço da sua vitrine</Label>
          <div className="flex h-13 items-center rounded-md border border-border bg-card px-4 focus-within:border-primary">
            <span className="text-muted-foreground">sacolinha.app/</span>
            <input
              id="storeSlug"
              name="storeSlug"
              required
              minLength={3}
              pattern="[a-z0-9-]{3,40}"
              className="min-w-0 flex-1 bg-transparent font-bold text-primary outline-none"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value.toLowerCase());
                setSlugStatus(null);
              }}
              onBlur={() => validateSlug(slug)}
            />
            {slugStatus?.ok && <CheckIcon className="text-green-700" aria-label="Disponível" />}
          </div>
          {slugStatus && !slugStatus.ok && <p className="text-sm font-semibold text-primary">{slugStatus.reason}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="city">Cidade onde você entrega</Label>
          <Input id="city" name="city" placeholder="Ex.: Guarapuava, PR" />
        </div>
        <div className="flex flex-col gap-2">
          <span id="segment-title" className="field-label">O que você revende?</span>
          <input type="hidden" name="segment" value={segment} />
          <div role="radiogroup" aria-labelledby="segment-title" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SEGMENT_IDS.map((id) => {
              const selected = segment === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setSegment(id);
                    setSegmentMissing(false);
                  }}
                  className={`flex flex-col items-start rounded-md border px-3.5 py-2.5 text-left transition ${
                    selected ? "border-foreground bg-primary text-white" : "border-border bg-card hover:border-foreground"
                  }`}
                >
                  <span className="text-[15px] font-bold">{SEGMENTS[id].label}</span>
                  <span className={`text-xs ${selected ? "text-white/75" : "text-muted-foreground"}`}>{SEGMENTS[id].example}</span>
                </button>
              );
            })}
          </div>
          {segmentMissing && <Notice kind="error">Escolha o que você revende.</Notice>}
          <p className="text-sm text-muted-foreground">Serve para sugerir categorias e saber se os produtos têm tamanho. Dá para mudar depois.</p>
        </div>
      </fieldset>

      <fieldset ref={(el) => { fieldsets.current[2] = el; }} className={step === 2 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="heading mb-2 text-4xl">E a sua sacola</legend>
        <p className="text-muted-foreground">Com isso a gente calcula seu lucro e te avisa antes do prazo de devolução. Revende para mais de uma empresa? Depois você abre uma sacola para cada uma.</p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="supplierName">Empresa que te passou a sacola</Label>
          <Input id="supplierName" name="supplierName" required minLength={2} maxLength={60} placeholder="Ex.: Distribuidora Center" />
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="bagReceivedOn">Recebi a sacola em</Label>
            <Input id="bagReceivedOn" name="bagReceivedOn" type="date" required defaultValue={today} />
          </div>
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="bagTermDays">Prazo para devolver</Label>
            <NativeSelect id="bagTermDays" name="bagTermDays" defaultValue="60" className="w-full">
              <option value="30">30 dias</option>
              <option value="60">60 dias</option>
              <option value="90">90 dias</option>
            </NativeSelect>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="commissionRate">Quanto fica pra você em cada venda (%)</Label>
          <Input id="commissionRate" name="commissionRate" type="number" min={0} max={100} step="0.5" required defaultValue={30} />
        </div>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="terms" required className="mt-0.5 size-5 accent-primary" />
          <span>Li e aceito os termos de uso e a política de privacidade</span>
        </label>
      </fieldset>

      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="outline" type="button" onClick={() => setStep((s) => s - 1)} className="h-14 px-7">
            Voltar
          </Button>
        )}
        {step < LAST_STEP ? (
          <Button type="button" onClick={next} className="h-14 flex-1 text-base">
            Continuar
          </Button>
        ) : (
          <Button type="submit" disabled={pending} className="h-14 flex-1 text-base">
            {pending ? "Criando sua loja…" : "Criar minha loja"}
          </Button>
        )}
      </div>

      <p className="text-center text-muted-foreground">
        Já tem conta? <Link href="/login" className="font-bold text-primary">Entrar</Link>
      </p>
    </form>
  );
}
