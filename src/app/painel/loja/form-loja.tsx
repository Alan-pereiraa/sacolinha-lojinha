"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { salvarLoja } from "../actions";
import { enviarFoto } from "@/lib/upload";
import {
  COR_VALIDA,
  FONTES,
  FORMATOS,
  TEMAS,
  contrasteComBranco,
  estiloDaLoja,
  type FonteId,
  type FormatoId,
  type TemaId,
} from "@/lib/temas";
import { SECOES_INFO, TEXTOS_PADRAO, VANTAGENS_PADRAO, conteudoDaLoja } from "@/lib/conteudo";
import { SEGMENTOS, SEGMENTO_IDS, categoriasDaLoja, segmentoDaLoja, type Loja, type Produto, type Secao, type SegmentoId, type Vantagem } from "@/lib/tipos";
import { linkWhatsApp } from "@/lib/formatar";
import { AvisoTopo, PerfilLoja, RedesSociais, SecoesDaVitrine } from "@/components/vitrine/secoes";
import { IconeUpload, IconeX } from "@/components/icones";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/components/aviso";
import { Label } from "@/components/ui/label";

const LARGURA_PREVIA = 1240;

type Textos = {
  aviso_topo: string;
  destaque_etiqueta: string;
  destaque_titulo: string;
  destaque_texto: string;
  destaque_botao: string;
  novidades_titulo: string;
  sobre_titulo: string;
  sobre_texto: string;
  contato_texto: string;
};

const CAMPOS_TEXTO: { chave: keyof Textos; rotulo: string; max: number; multilinha?: boolean; dica?: string }[] = [
  { chave: "aviso_topo", rotulo: "Faixa do topo", max: 140, dica: "Deixe vazio para tirar a faixa." },
  { chave: "destaque_etiqueta", rotulo: "Destaque · etiqueta", max: 40 },
  { chave: "destaque_titulo", rotulo: "Destaque · título", max: 90 },
  { chave: "destaque_texto", rotulo: "Destaque · texto", max: 240, multilinha: true },
  { chave: "destaque_botao", rotulo: "Destaque · botão", max: 30 },
  { chave: "novidades_titulo", rotulo: "Título dos produtos", max: 60 },
  { chave: "sobre_titulo", rotulo: "Sobre mim · título", max: 60 },
  { chave: "sobre_texto", rotulo: "Sobre mim · texto", max: 1200, multilinha: true, dica: "A seção só aparece com texto." },
  { chave: "contato_texto", rotulo: "Faixa do WhatsApp · texto", max: 160 },
];

function Grupo({ titulo, children, aberto = false }: { titulo: string; children: React.ReactNode; aberto?: boolean }) {
  return (
    <details open={aberto} className="cartao group">
      <summary className="flex cursor-pointer list-none items-center justify-between font-bold">
        {titulo}
        <span className="text-primary transition group-open:rotate-45" aria-hidden="true">+</span>
      </summary>
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </details>
  );
}

export function FormLoja({ loja, produtos }: { loja: Loja; produtos: Produto[] }) {
  const [estado, acao, salvando] = useActionState(salvarLoja, undefined);
  const [nome, setNome] = useState(loja.nome);
  const [tema, setTema] = useState<TemaId>(loja.tema as TemaId);
  const [cor, setCor] = useState(loja.cor_personalizada ?? "");
  const [fonte, setFonte] = useState<FonteId>(loja.fonte as FonteId);
  const [formato, setFormato] = useState<FormatoId>(loja.formato as FormatoId);
  const [logo, setLogo] = useState(loja.logo_url ?? "");
  const [capa, setCapa] = useState(loja.capa_url ?? "");
  const [instagram, setInstagram] = useState(loja.instagram ?? "");
  const [tiktok, setTiktok] = useState(loja.tiktok ?? "");
  const [segmento, setSegmento] = useState<SegmentoId>(segmentoDaLoja(loja));
  const [categorias, setCategorias] = useState<string[]>(categoriasDaLoja(loja));
  const [novaCategoria, setNovaCategoria] = useState("");
  const sugeridas = SEGMENTOS[segmento].categorias;
  const iguaisSugeridas = categorias.length === sugeridas.length && categorias.every((c, i) => c === sugeridas[i]);

  function trocarSegmento(s: SegmentoId) {
    // Se as categorias ainda eram as sugeridas, acompanham o novo segmento
    if (iguaisSugeridas || categorias.length === 0) setCategorias(SEGMENTOS[s].categorias);
    setSegmento(s);
  }

  function addCategoria() {
    const c = novaCategoria.trim().slice(0, 40);
    if (!c || categorias.some((x) => x.toLowerCase() === c.toLowerCase())) return setNovaCategoria("");
    setCategorias((l) => [...l, c].slice(0, 30));
    setNovaCategoria("");
  }

  const moverCategoria = (i: number, d: -1 | 1) =>
    setCategorias((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const [textos, setTextos] = useState<Textos>({
    aviso_topo: loja.aviso_topo ?? TEXTOS_PADRAO.aviso_topo,
    destaque_etiqueta: loja.destaque_etiqueta ?? "",
    destaque_titulo: loja.destaque_titulo ?? "",
    destaque_texto: loja.destaque_texto ?? "",
    destaque_botao: loja.destaque_botao ?? "",
    novidades_titulo: loja.novidades_titulo ?? "",
    sobre_titulo: loja.sobre_titulo ?? "",
    sobre_texto: loja.sobre_texto ?? "",
    contato_texto: loja.contato_texto ?? "",
  });
  const inicial = conteudoDaLoja(loja);
  const [secoes, setSecoes] = useState<Secao[]>(inicial.secoes);
  const [vantagens, setVantagens] = useState<Vantagem[]>(() => {
    const v = Array.isArray(loja.vantagens) ? loja.vantagens : VANTAGENS_PADRAO;
    return [...v, ...Array(4).fill({ titulo: "", texto: "" })].slice(0, 4);
  });
  const [enviando, setEnviando] = useState<"" | "logo" | "capa">("");
  const [erroFoto, setErroFoto] = useState("");
  const [copiado, setCopiado] = useState(false);

  // Prévia: a vitrine desenhada na largura real e reduzida para caber na coluna
  const caixaPrevia = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  useEffect(() => {
    const el = caixaPrevia.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / LARGURA_PREVIA)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const link = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/${loja.slug}`;
  const corValida = COR_VALIDA.test(cor);
  const contrasteBaixo = corValida && contrasteComBranco(cor) < 4.5;

  async function subir(arq: File | undefined, tipo: "logo" | "capa") {
    if (!arq) return;
    setErroFoto("");
    setEnviando(tipo);
    try {
      const url = await enviarFoto(arq, loja.id, tipo);
      if (tipo === "logo") setLogo(url);
      else setCapa(url);
    } catch (e) {
      setErroFoto((e as Error).message);
    } finally {
      setEnviando("");
    }
  }

  const mover = (i: number, d: -1 | 1) =>
    setSecoes((s) => {
      const j = i + d;
      // a 1ª posição é fixa da grade de produtos
      if (j < 1 || j >= s.length || i < 1) return s;
      const n = [...s];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const lojaPrevia: Loja = {
    ...loja,
    nome: nome || "Sua loja",
    tema,
    cor_personalizada: corValida ? cor : null,
    fonte,
    formato,
    logo_url: logo || null,
    capa_url: capa || null,
    instagram: instagram.replace(/^@/, "") || null,
    tiktok: tiktok.replace(/^@/, "") || null,
    ...textos,
    secoes,
    vantagens: vantagens.filter((v) => v.titulo.trim()),
    segmento,
    categorias,
  };
  const conteudo = conteudoDaLoja(lojaPrevia);
  const classeFonte = FONTES[fonte].classe;

  return (
    <form action={acao} className="flex flex-wrap items-start gap-6">
      <input type="hidden" name="tema" value={tema} />
      <input type="hidden" name="cor_personalizada" value={corValida ? cor : ""} />
      <input type="hidden" name="fonte" value={fonte} />
      <input type="hidden" name="formato" value={formato} />
      <input type="hidden" name="logo_url" value={logo} />
      <input type="hidden" name="capa_url" value={capa} />
      <input type="hidden" name="secoes" value={JSON.stringify(secoes)} />
      <input type="hidden" name="vantagens" value={JSON.stringify(vantagens)} />
      <input type="hidden" name="segmento" value={segmento} />
      {/* iguais às sugeridas: guarda vazio, para acompanhar o segmento */}
      <input type="hidden" name="categorias" value={JSON.stringify(iguaisSugeridas ? [] : categorias)} />

      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
        {estado?.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
        {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}

        <Grupo titulo="Identidade" aberto>
          <div className="flex flex-col gap-2">
            <Label htmlFor="nome">Nome da loja</Label>
            <Input id="nome" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required  />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-[1_1_180px] flex-col gap-2">
              <Label htmlFor="whatsapp">WhatsApp da loja</Label>
              <Input id="whatsapp" name="whatsapp" defaultValue={loja.whatsapp ?? ""} required inputMode="tel"  />
            </div>
            <div className="flex flex-[1_1_180px] flex-col gap-2">
              <Label htmlFor="cidade">Cidade</Label>
              <Input id="cidade" name="cidade" defaultValue={loja.cidade ?? ""}  />
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-md bg-muted px-3.5 py-3">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{link}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`${window.location.origin}/${loja.slug}`);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
              }}
              className="h-9 rounded-full bg-card px-3.5 text-[13px] font-bold text-primary"
            >
              {copiado ? "Copiado!" : "Copiar link"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(["logo", "capa"] as const).map((tipo) => (
              <label key={tipo} className="flex h-22 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border-[1.5px] border-dashed border-primary text-[13px] font-bold text-primary">
                <IconeUpload />
                {enviando === tipo ? "Enviando…" : tipo === "logo" ? (logo ? "Trocar logo" : "Enviar logo") : capa ? "Trocar capa" : "Foto de capa"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => subir(e.target.files?.[0], tipo)} />
              </label>
            ))}
          </div>
          {(logo || capa) && (
            <div className="flex gap-4 text-[13px]">
              {logo && <button type="button" onClick={() => setLogo("")} className="font-semibold text-muted-foreground underline">Tirar logo</button>}
              {capa && <button type="button" onClick={() => setCapa("")} className="font-semibold text-muted-foreground underline">Tirar capa</button>}
            </div>
          )}
          {erroFoto && <p className="text-sm font-semibold text-primary">{erroFoto}</p>}
        </Grupo>

        <Grupo titulo="O que você vende" aberto>
          <div className="flex flex-col gap-2">
            <Label htmlFor="segmento">Segmento</Label>
            <NativeSelect id="segmento" value={segmento} onChange={(e) => trocarSegmento(e.target.value as SegmentoId)} className="w-full">
              {SEGMENTO_IDS.map((id) => (
                <option key={id} value={id}>{SEGMENTOS[id].nome} ({SEGMENTOS[id].exemplo})</option>
              ))}
            </NativeSelect>
            <span className="text-[12px] text-muted-foreground">
              {SEGMENTOS[segmento].tamanhos
                ? "Produtos novos começam com tamanhos (dá para marcar “Sem tamanho” em cada um)."
                : "Produtos novos começam sem tamanho: só código de barras e quantidade."}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="rotulo">Categorias da vitrine</span>
            <ul className="flex flex-col gap-1.5">
              {categorias.map((c, i) => (
                <li key={c} className="flex items-center gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{c}</span>
                  <button type="button" aria-label={`Subir ${c}`} disabled={i === 0} onClick={() => moverCategoria(i, -1)} className="flex size-8 items-center justify-center rounded-sm font-bold hover:bg-muted disabled:opacity-30">↑</button>
                  <button type="button" aria-label={`Descer ${c}`} disabled={i === categorias.length - 1} onClick={() => moverCategoria(i, 1)} className="flex size-8 items-center justify-center rounded-sm font-bold hover:bg-muted disabled:opacity-30">↓</button>
                  <button type="button" aria-label={`Tirar ${c}`} onClick={() => setCategorias((l) => l.filter((x) => x !== c))} className="flex size-8 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                    <IconeX tamanho={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <label htmlFor="nova-categoria" className="sr-only">Nova categoria</label>
              <Input
                id="nova-categoria"
                value={novaCategoria}
                maxLength={40}
                onChange={(e) => setNovaCategoria(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCategoria();
                  }
                }}
                placeholder="Nova categoria, ex.: Camisas de time"
                className="h-11"
              />
              <Button variant="outline" type="button" onClick={addCategoria} className="h-11 shrink-0 px-4">Adicionar</Button>
            </div>
            {!iguaisSugeridas && (
              <button type="button" onClick={() => setCategorias(sugeridas)} className="self-start text-[13px] font-semibold text-muted-foreground underline">
                Usar as sugeridas para {SEGMENTOS[segmento].nome}
              </button>
            )}
            <span className="text-[12px] text-muted-foreground">Na vitrine só aparecem as categorias que têm produtos. Ao cadastrar um produto você também pode criar uma categoria nova.</span>
          </div>
        </Grupo>

        <Grupo titulo="Cores e estilo" aberto>
          <span className="rotulo">Cor da loja</span>
          <div className="flex flex-wrap gap-4">
            {(Object.keys(TEMAS) as TemaId[]).map((t) => {
              const on = !corValida && t === tema;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setTema(t);
                    setCor("");
                  }}
                  className="flex min-w-15 flex-col items-center gap-1.5 text-[13px] font-semibold"
                >
                  <span
                    className="flex size-13 items-center justify-center rounded-full"
                    style={{ background: TEMAS[t].cores.petal, boxShadow: on ? `0 0 0 3px #fff, 0 0 0 5px ${TEMAS[t].cores.deep}` : "none" }}
                  >
                    <span className="size-5 rounded-full" style={{ background: TEMAS[t].cores.deep }} />
                  </span>
                  {TEMAS[t].nome}
                </button>
              );
            })}
            <label className="flex min-w-15 cursor-pointer flex-col items-center gap-1.5 text-[13px] font-semibold">
              <span
                className="relative flex size-13 items-center justify-center overflow-hidden rounded-full"
                style={{
                  background: corValida ? cor : "conic-gradient(#e11d48, #f59e0b, #10b981, #3b82f6, #8b5cf6, #e11d48)",
                  boxShadow: corValida ? `0 0 0 3px #fff, 0 0 0 5px ${cor}` : "none",
                }}
              >
                <input
                  type="color"
                  aria-label="Escolher qualquer cor"
                  value={corValida ? cor : "#111111"}
                  onChange={(e) => setCor(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </span>
              Qualquer cor
            </label>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="cor-hex" className="text-sm">Código da cor</label>
            <Input
              id="cor-hex"
              value={cor}
              onChange={(e) => setCor(e.target.value.startsWith("#") || !e.target.value ? e.target.value : `#${e.target.value}`)}
              placeholder="#111111"
              maxLength={7}
              className="h-10 w-32 px-3 font-mono"
            />
          </div>
          {contrasteBaixo && (
            <p className="text-[13px] text-muted-foreground">
              Essa cor é clara para texto branco. A vitrine usa um tom mais escuro dela nos botões, para continuar legível.
            </p>
          )}

          <span className="rotulo">Estilo das letras</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(FONTES) as FonteId[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={f === fonte}
                onClick={() => setFonte(f)}
                className={`flex h-18 flex-col items-center justify-center rounded-md border-[1.5px] ${f === fonte ? "border-foreground bg-muted" : "border-border bg-card"}`}
              >
                <span className={`text-xl ${FONTES[f].classe}`}>Aa</span>
                <span className="text-[12px] font-semibold text-muted-foreground">{FONTES[f].nome}</span>
              </button>
            ))}
          </div>

          <span className="rotulo">Formato (fotos, botões e cartões)</span>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(FORMATOS) as FormatoId[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={f === formato}
                onClick={() => setFormato(f)}
                className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-md border-[1.5px] text-[12px] font-semibold ${f === formato ? "border-foreground bg-muted" : "border-border bg-card"}`}
              >
                <span className={`h-9 w-7 bg-[#BDBDBD] ${FORMATOS[f].mini}`} />
                {FORMATOS[f].nome}
              </button>
            ))}
          </div>
        </Grupo>

        <Grupo titulo="Seções da vitrine">
          <p className="-mt-2 text-[13px] text-muted-foreground">Os produtos vêm logo depois do perfil. Ligue, desligue e mude a ordem do resto.</p>
          <ul className="flex flex-col gap-2">
            {secoes.map((s, i) => (
              <li key={s.id} className={`flex items-center gap-3 rounded-md border-[1.5px] px-3.5 py-2.5 ${s.visivel ? "border-border bg-card" : "border-dashed border-border bg-background"}`}>
                <input
                  type="checkbox"
                  aria-label={`Mostrar ${SECOES_INFO[s.id].nome}`}
                  checked={s.visivel}
                  disabled={s.id === "novidades"}
                  onChange={() => setSecoes((l) => l.map((x) => (x.id === s.id ? { ...x, visivel: !x.visivel } : x)))}
                  className="size-5 shrink-0 accent-primary"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={`font-semibold ${s.visivel ? "" : "text-muted-foreground"}`}>{SECOES_INFO[s.id].nome}</span>
                  <span className="truncate text-[12px] text-muted-foreground">{SECOES_INFO[s.id].descricao}</span>
                </span>
                <span className="flex gap-1">
                  <button type="button" aria-label={`Subir ${SECOES_INFO[s.id].nome}`} disabled={i <= 1} onClick={() => mover(i, -1)} className="flex size-9 items-center justify-center rounded-sm bg-muted font-bold text-foreground disabled:opacity-30">↑</button>
                  <button type="button" aria-label={`Descer ${SECOES_INFO[s.id].nome}`} disabled={i === 0 || i === secoes.length - 1} onClick={() => mover(i, 1)} className="flex size-9 items-center justify-center rounded-sm bg-muted font-bold text-foreground disabled:opacity-30">↓</button>
                </span>
              </li>
            ))}
          </ul>
        </Grupo>

        <Grupo titulo="Textos">
          <p className="-mt-2 text-[13px] text-muted-foreground">
            Vazio usa o texto padrão. Coloque uma palavra entre <strong>*asteriscos*</strong> para ela ficar em itálico na cor da loja.
          </p>
          {CAMPOS_TEXTO.map((c) => (
            <div key={c.chave} className="flex flex-col gap-1.5">
              <Label htmlFor={c.chave}>{c.rotulo}</Label>
              {c.multilinha ? (
                <Textarea
                  id={c.chave}
                  name={c.chave}
                  rows={c.chave === "sobre_texto" ? 5 : 3}
                  maxLength={c.max}
                  value={textos[c.chave]}
                  onChange={(e) => setTextos((t) => ({ ...t, [c.chave]: e.target.value }))}
                  placeholder={TEXTOS_PADRAO[c.chave] || "Conte um pouco sobre você e a sua loja"}
                  className="text-sm"
                />
              ) : (
                <Input
                  id={c.chave}
                  name={c.chave}
                  maxLength={c.max}
                  value={textos[c.chave]}
                  onChange={(e) => setTextos((t) => ({ ...t, [c.chave]: e.target.value }))}
                  placeholder={TEXTOS_PADRAO[c.chave]}
                  
                />
              )}
              {c.dica && <span className="text-[12px] text-muted-foreground">{c.dica}</span>}
            </div>
          ))}
        </Grupo>

        <Grupo titulo="Vantagens">
          <p className="-mt-2 text-[13px] text-muted-foreground">Até 4. Deixe o título vazio para tirar uma.</p>
          {vantagens.map((v, i) => (
            <div key={i} className="flex flex-wrap gap-2 rounded-md bg-background p-3">
              <label className="sr-only" htmlFor={`vant-t-${i}`}>Vantagem {i + 1}: título</label>
              <Input
                id={`vant-t-${i}`}
                value={v.titulo}
                maxLength={40}
                onChange={(e) => setVantagens((l) => l.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))}
                placeholder="Título"
                className="h-11 flex-[1_1_140px]"
              />
              <label className="sr-only" htmlFor={`vant-x-${i}`}>Vantagem {i + 1}: texto</label>
              <Input
                id={`vant-x-${i}`}
                value={v.texto}
                maxLength={80}
                onChange={(e) => setVantagens((l) => l.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))}
                placeholder="Texto curto"
                className="h-11 flex-[2_1_180px]"
              />
            </div>
          ))}
        </Grupo>

        <Grupo titulo="Redes sociais">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="instagram">Instagram</Label>
            <Input id="instagram" name="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@sualoja"  />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tiktok">TikTok</Label>
            <Input id="tiktok" name="tiktok" value={tiktok} onChange={(e) => setTiktok(e.target.value)} placeholder="@sualoja"  />
          </div>
        </Grupo>

        <Button disabled={salvando || !!enviando} className="h-14 text-base">
          {salvando ? "Salvando…" : "Salvar e publicar"}
        </Button>
      </div>

      {/* Prévia ao vivo: as mesmas seções da vitrine, reduzidas */}
      <section aria-label="Prévia da vitrine" className="min-w-0 flex-[2_1_460px] overflow-hidden rounded-md border border-border bg-card lg:sticky lg:top-6">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="ml-2 flex h-7 flex-1 items-center truncate rounded-full bg-background px-3.5 text-xs text-muted-foreground">{link}</span>
        </div>
        <div ref={caixaPrevia} className="max-h-[78vh] overflow-y-auto">
          <div
            inert
            style={{ ...estiloDaLoja({ tema, cor_personalizada: corValida ? cor : null, fonte, formato }), width: LARGURA_PREVIA, zoom }}
            className="bg-background pb-10 text-foreground"
          >
            <AvisoTopo texto={conteudo.aviso_topo} />
            <PerfilLoja loja={lojaPrevia} conteudo={conteudo} fonte={classeFonte} whats="#" totalPecas={produtos.length} />
            <div className="h-6" />
            <SecoesDaVitrine
              loja={lojaPrevia}
              conteudo={conteudo}
              fonte={classeFonte}
              formatoFoto={FORMATOS[formato].foto}
              whats={linkWhatsApp(loja.whatsapp, "") ?? "#"}
              produtos={produtos.slice(0, 10)}
              resumo={produtos}
              categoria={null}
              linkProduto={false}
            />
            <div className="mx-auto mt-10 max-w-[1240px] px-6 text-sm"><RedesSociais loja={lojaPrevia} /></div>
          </div>
        </div>
      </section>
    </form>
  );
}
