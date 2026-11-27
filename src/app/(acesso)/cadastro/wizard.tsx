"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { cadastrar, checarSlug } from "../actions";
import { slugify } from "@/lib/formatar";
import { SEGMENTOS, SEGMENTO_IDS, type SegmentoId } from "@/lib/tipos";
import { IconeCheck } from "@/components/icones";
import { AvisoConfig } from "@/components/aviso-config";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

const PASSOS = [
  { titulo: "Seus dados", sub: "Nome, contato e senha" },
  { titulo: "Sua loja", sub: "Nome, endereço e o que você vende" },
  { titulo: "Sua sacola", sub: "Prazo e lucro" },
];

export function WizardCadastro() {
  const [estado, acao, enviando] = useActionState(cadastrar, undefined);
  const [passo, setPasso] = useState(0);
  const [nomeLoja, setNomeLoja] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditado, setSlugEditado] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{ ok: boolean; motivo?: string } | null>(null);
  const [segmento, setSegmento] = useState<SegmentoId | "">("");
  const [faltaSegmento, setFaltaSegmento] = useState(false);
  const etapas = useRef<(HTMLFieldSetElement | null)[]>([]);

  const hoje = new Date().toISOString().slice(0, 10);

  async function verificarSlug(valor: string) {
    if (!valor) return setSlugStatus(null);
    const r = await checarSlug(valor);
    setSlug(r.slug);
    setSlugStatus({ ok: r.ok, motivo: r.motivo });
  }

  function avancar() {
    const atual = etapas.current[passo];
    const campos = atual ? Array.from(atual.querySelectorAll<HTMLInputElement>("input, select")) : [];
    for (const c of campos) {
      if (!c.checkValidity()) {
        c.reportValidity();
        return;
      }
    }
    if (passo === 1 && slugStatus && !slugStatus.ok) return;
    if (passo === 1 && !segmento) {
      document.getElementById("segmento-titulo")?.scrollIntoView({ block: "center", behavior: "smooth" });
      setFaltaSegmento(true);
      return;
    }
    setPasso((p) => Math.min(2, p + 1));
  }

  if (estado?.ok) {
    return (
      <div className="flex w-full max-w-lg flex-col gap-4 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-white">
          <IconeCheck tamanho={30} />
        </span>
        <h2 className="titulo text-4xl">Confira seu e-mail</h2>
        <p className="text-muted-foreground">{estado.ok}</p>
        <Link href="/login" className="font-bold text-primary">Ir para o login</Link>
      </div>
    );
  }

  return (
    <form action={acao} className="flex w-full max-w-xl flex-col gap-6" noValidate={false}>
      <ol className="flex gap-2" aria-label="Passos do cadastro">
        {PASSOS.map((p, i) => (
          <li key={p.titulo} className="flex flex-1 flex-col gap-2">
            <span className={`h-1.5 rounded-full ${i <= passo ? "bg-primary" : "bg-border"}`} />
            <span className={`text-xs font-bold ${i === passo ? "text-primary" : "text-muted-foreground"}`}>
              {i + 1}. {p.titulo}
            </span>
          </li>
        ))}
      </ol>

      <AvisoConfig />
      {estado?.erro && (
        <Aviso tipo="erro">{estado.erro}</Aviso>
      )}

      {/* Passo 1 */}
      <fieldset ref={(el) => { etapas.current[0] = el; }} className={passo === 0 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="titulo mb-4 text-4xl">Primeiro, você</legend>
        <div className="flex flex-col gap-2">
          <Label htmlFor="nome">Seu nome</Label>
          <Input id="nome" name="nome" required minLength={2} placeholder="Como seus clientes te chamam" autoComplete="name" />
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required  placeholder="voce@email.com" autoComplete="email" />
          </div>
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input id="whatsapp" name="whatsapp" type="tel" required minLength={10} placeholder="(42) 9 9999-0000" autoComplete="tel" />
          </div>
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">O WhatsApp é por onde as clientes vão te chamar a partir da vitrine.</p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="senha">Crie uma senha</Label>
          <Input id="senha" name="senha" type="password" required minLength={8} placeholder="Mínimo de 8 caracteres" autoComplete="new-password" />
        </div>
      </fieldset>

      {/* Passo 2 */}
      <fieldset ref={(el) => { etapas.current[1] = el; }} className={passo === 1 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="titulo mb-4 text-4xl">Agora, a sua loja</legend>
        <div className="flex flex-col gap-2">
          <Label htmlFor="loja_nome">Nome da loja</Label>
          <Input
            id="loja_nome"
            name="loja_nome"
            required
            minLength={2}
            
            value={nomeLoja}
            onChange={(e) => {
              setNomeLoja(e.target.value);
              if (!slugEditado) setSlug(slugify(e.target.value));
            }}
            onBlur={() => !slugEditado && verificarSlug(slugify(nomeLoja))}
            placeholder="Ex.: Mania Store"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="loja_slug">Endereço da sua vitrine</Label>
          <div className="flex h-13 items-center rounded-md border border-border bg-card px-4 focus-within:border-primary">
            <span className="text-muted-foreground">sacolinha.app/</span>
            <input
              id="loja_slug"
              name="loja_slug"
              required
              minLength={3}
              pattern="[a-z0-9-]{3,40}"
              className="min-w-0 flex-1 bg-transparent font-bold text-primary outline-none"
              value={slug}
              onChange={(e) => {
                setSlugEditado(true);
                setSlug(e.target.value.toLowerCase());
                setSlugStatus(null);
              }}
              onBlur={() => verificarSlug(slug)}
            />
            {slugStatus?.ok && <IconeCheck className="text-green-700" aria-label="Disponível" />}
          </div>
          {slugStatus && !slugStatus.ok && <p className="text-sm font-semibold text-primary">{slugStatus.motivo}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="cidade">Cidade onde você entrega</Label>
          <Input id="cidade" name="cidade" placeholder="Ex.: Guarapuava, PR" />
        </div>
        <div className="flex flex-col gap-2">
          <span id="segmento-titulo" className="rotulo">O que você revende?</span>
          <input type="hidden" name="segmento" value={segmento} />
          <div role="radiogroup" aria-labelledby="segmento-titulo" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SEGMENTO_IDS.map((id) => {
              const on = segmento === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setSegmento(id);
                    setFaltaSegmento(false);
                  }}
                  className={`flex flex-col items-start rounded-md border px-3.5 py-2.5 text-left transition ${
                    on ? "border-foreground bg-primary text-white" : "border-border bg-card hover:border-foreground"
                  }`}
                >
                  <span className="text-[15px] font-bold">{SEGMENTOS[id].nome}</span>
                  <span className={`text-xs ${on ? "text-white/75" : "text-muted-foreground"}`}>{SEGMENTOS[id].exemplo}</span>
                </button>
              );
            })}
          </div>
          {faltaSegmento && <Aviso tipo="erro">Escolha o que você revende.</Aviso>}
          <p className="text-sm text-muted-foreground">Serve para sugerir categorias e saber se os produtos têm tamanho. Dá para mudar depois.</p>
        </div>
      </fieldset>

      {/* Passo 3 */}
      <fieldset ref={(el) => { etapas.current[2] = el; }} className={passo === 2 ? "flex flex-col gap-4" : "hidden"}>
        <legend className="titulo mb-2 text-4xl">E a sua sacola</legend>
        <p className="text-muted-foreground">Com isso a gente calcula seu lucro e te avisa antes do prazo de devolução. Revende para mais de uma empresa? Depois você abre uma sacola para cada uma.</p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="empresa_nome">Empresa que te passou a sacola</Label>
          <Input id="empresa_nome" name="empresa_nome" required minLength={2} maxLength={60} placeholder="Ex.: Distribuidora Center" />
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="sacola_recebida_em">Recebi a sacola em</Label>
            <Input id="sacola_recebida_em" name="sacola_recebida_em" type="date" required defaultValue={hoje}  />
          </div>
          <div className="flex flex-[1_1_220px] flex-col gap-2">
            <Label htmlFor="sacola_dias">Prazo para devolver</Label>
            <NativeSelect id="sacola_dias" name="sacola_dias" defaultValue="60" className="w-full">
              <option value="30">30 dias</option>
              <option value="60">60 dias</option>
              <option value="90">90 dias</option>
            </NativeSelect>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="percentual_lucro">Quanto fica pra você em cada venda (%)</Label>
          <Input id="percentual_lucro" name="percentual_lucro" type="number" min={0} max={100} step="0.5" required defaultValue={30}  />
        </div>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="termos" required className="mt-0.5 size-5 accent-primary" />
          <span>Li e aceito os termos de uso e a política de privacidade</span>
        </label>
      </fieldset>

      <div className="flex gap-3">
        {passo > 0 && (
          <Button variant="outline" type="button" onClick={() => setPasso((p) => p - 1)} className="h-14 px-7">
            Voltar
          </Button>
        )}
        {passo < 2 ? (
          <Button type="button" onClick={avancar} className="h-14 flex-1 text-base">
            Continuar
          </Button>
        ) : (
          <Button type="submit" disabled={enviando} className="h-14 flex-1 text-base">
            {enviando ? "Criando sua loja…" : "Criar minha loja"}
          </Button>
        )}
      </div>

      <p className="text-center text-muted-foreground">
        Já tem conta? <Link href="/login" className="font-bold text-primary">Entrar</Link>
      </p>
    </form>
  );
}
