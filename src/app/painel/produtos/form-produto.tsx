"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { salvarProduto } from "../actions";
import { nomeCategoria, nomeDaSacola, type Produto, type SacolaComEmpresa } from "@/lib/tipos";
import { GRADES, TAMANHO_UNICO, ehUnico, ordenarTamanhos, temTamanhos } from "@/lib/tamanhos";
import { enviarFoto } from "@/lib/upload";
import { LeitorCodigo } from "@/components/leitor-codigo";
import { IconeCodigo, IconeMais, IconeUpload, IconeX } from "@/components/icones";

type LinhaVariante = { chave: string; id?: string; tamanho: string; codigo_barras: string; estoque: number; vendidos: number };

/** Dados para começar um cadastro novo: copiados de outro produto ou guardados do último salvo. */
export type InicioProduto = {
  nome?: string;
  categoria?: string;
  preco?: string;
  cor?: string;
  descricao?: string;
  fotos?: string[];
  comTamanhos?: boolean;
  tamanhos?: string[];
};

const NOVA = "__nova__";
let seq = 0;
const novaLinha = (tamanho = "", codigo = ""): LinhaVariante => ({ chave: `nova-${++seq}`, tamanho, codigo_barras: codigo, estoque: 1, vendidos: 0 });

export function FormProduto({
  lojaId,
  produto,
  inicio,
  codigoInicial,
  sacolas = [],
  sacolaInicial,
  categorias,
  segmentoComTamanhos,
}: {
  lojaId: string;
  produto?: Produto;
  inicio?: InicioProduto;
  codigoInicial?: string;
  sacolas?: SacolaComEmpresa[];
  sacolaInicial?: string;
  categorias: string[];
  segmentoComTamanhos: boolean;
}) {
  // Sacola só se escolhe entre as abertas; produto de sacola fechada fica onde está
  const sacolaAtual = produto ? produto.sacola_id : sacolaInicial;
  const podeEscolherSacola = sacolas.length > 1 && (!produto || sacolas.some((s) => s.id === produto.sacola_id));
  const [estado, acao, salvando] = useActionState(salvarProduto, undefined);
  const [fotos, setFotos] = useState<string[]>(produto?.fotos ?? inicio?.fotos ?? []);
  const [enviando, setEnviando] = useState(false);
  const [erroFoto, setErroFoto] = useState("");
  const [lendoLinha, setLendoLinha] = useState<string | null>(null);

  const [comTamanhos, setComTamanhos] = useState<boolean>(
    produto ? temTamanhos(produto.variantes) : (inicio?.comTamanhos ?? segmentoComTamanhos),
  );
  const [variantes, setVariantes] = useState<LinhaVariante[]>(() => {
    if (produto?.variantes?.length) {
      return ordenarTamanhos(produto.variantes).map((v) => ({
        chave: v.id,
        id: v.id,
        tamanho: ehUnico(v.tamanho) ? "" : v.tamanho,
        codigo_barras: v.codigo_barras ?? "",
        estoque: v.estoque,
        vendidos: v.vendidos,
      }));
    }
    if (inicio?.tamanhos?.length) return inicio.tamanhos.map((t, i) => novaLinha(t, i === 0 ? (codigoInicial ?? "") : ""));
    return [novaLinha("", codigoInicial ?? "")];
  });

  // Categoria: as da loja + a atual do produto (se for de fora da lista) + "nova categoria"
  const categoriaInicial = produto?.categoria ?? inicio?.categoria ?? categorias[0] ?? "Outros";
  const opcoes = [...new Set([...categorias, nomeCategoria(categoriaInicial)])];
  const [categoria, setCategoria] = useState(nomeCategoria(categoriaInicial));
  const [novaCategoria, setNovaCategoria] = useState("");
  const categoriaFinal = categoria === NOVA ? novaCategoria.trim() : categoria;

  async function aoEscolherFotos(lista: FileList | null) {
    if (!lista?.length) return;
    setErroFoto("");
    setEnviando(true);
    try {
      for (const arq of Array.from(lista).slice(0, 6 - fotos.length)) {
        const url = await enviarFoto(arq, lojaId, "produto");
        setFotos((f) => [...f, url]);
      }
    } catch (e) {
      setErroFoto((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const mudar = (chave: string, campo: Partial<LinhaVariante>) =>
    setVariantes((vs) => vs.map((v) => (v.chave === chave ? { ...v, ...campo } : v)));

  function trocarModo(com: boolean) {
    if (com === comTamanhos) return;
    if (!com && variantes.length > 1) {
      const ok = window.confirm("Sem tamanhos, o produto fica só com o primeiro código e estoque. Os outros tamanhos serão removidos. Continuar?");
      if (!ok) return;
      setVariantes((vs) => [{ ...vs[0], tamanho: "" }]);
    }
    setComTamanhos(com);
  }

  /** Grade pronta: cria as linhas dos tamanhos que faltam (a primeira linha vazia é aproveitada). */
  function aplicarGrade(tamanhos: string[]) {
    setVariantes((vs) => {
      const lista = vs.map((v) => ({ ...v }));
      const existentes = new Set(lista.map((v) => v.tamanho.toUpperCase()).filter(Boolean));
      for (const t of tamanhos) {
        if (existentes.has(t.toUpperCase())) continue;
        const vazia = lista.find((v) => !v.tamanho.trim());
        if (vazia) vazia.tamanho = t;
        else lista.push(novaLinha(t));
      }
      return lista;
    });
  }

  const linhasEnviadas = comTamanhos ? variantes : variantes.slice(0, 1).map((v) => ({ ...v, tamanho: TAMANHO_UNICO }));
  const unica = variantes[0];

  const campoCodigo = (v: LinhaVariante, grande = false) => (
    <div className={`flex min-w-0 flex-col gap-1 ${grande ? "flex-[1_1_240px]" : "flex-[1_1_180px]"}`}>
      <label htmlFor={`cod-${v.chave}`} className={grande ? "rotulo" : "text-xs font-semibold"}>Código de barras da etiqueta</label>
      <div className="flex gap-1.5">
        <input
          id={`cod-${v.chave}`}
          value={v.codigo_barras}
          onChange={(e) => mudar(v.chave, { codigo_barras: e.target.value.trim() })}
          inputMode="numeric"
          className={`campo min-w-0 ${grande ? "" : "h-11"}`}
          placeholder="789…"
        />
        <button
          type="button"
          aria-label="Ler código com a câmera"
          onClick={() => setLendoLinha(lendoLinha === v.chave ? null : v.chave)}
          className={`flex shrink-0 items-center justify-center rounded-[var(--raio)] bg-ink text-white ${grande ? "size-13" : "size-11"}`}
        >
          <IconeCodigo tamanho={18} />
        </button>
      </div>
    </div>
  );

  const leitor = (v: LinhaVariante) =>
    lendoLinha === v.chave && (
      <LeitorCodigo
        className="h-52"
        onLeitura={(c) => {
          mudar(v.chave, { codigo_barras: c });
          setLendoLinha(null);
        }}
      />
    );

  return (
    <form action={acao} className="flex flex-wrap items-start gap-6">
      {produto && <input type="hidden" name="id" value={produto.id} />}
      {fotos.map((f) => <input key={f} type="hidden" name="fotos" value={f} />)}
      <input type="hidden" name="categoria" value={categoriaFinal} />
      <input type="hidden" name="variantes" value={JSON.stringify(linhasEnviadas.map(({ id, tamanho, codigo_barras, estoque }) => ({ id, tamanho, codigo_barras, estoque })))} />

      <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
        {estado?.erro && <p role="alert" className="rounded-md border border-[#C1121F] bg-[#FDECEC] px-4 py-3 text-sm font-semibold text-[#8A0F17]">{estado.erro}</p>}

        <section className="cartao flex flex-col gap-4">
          {podeEscolherSacola && (
            <div className="flex flex-col gap-2">
              <label htmlFor="sacola_id" className="rotulo">Sacola (fornecedor)</label>
              <select
                id="sacola_id"
                name="sacola_id"
                required
                defaultValue={sacolas.some((s) => s.id === sacolaAtual) ? (sacolaAtual ?? "") : ""}
                className="campo"
              >
                <option value="" disabled>Escolha a sacola</option>
                {sacolas.map((s) => (
                  <option key={s.id} value={s.id}>{nomeDaSacola(s)} · {Number(s.percentual_lucro)}% de lucro</option>
                ))}
              </select>
            </div>
          )}
          {!podeEscolherSacola && sacolas.length === 1 && !produto && <input type="hidden" name="sacola_id" value={sacolas[0].id} />}
          <div className="flex flex-col gap-2">
            <label htmlFor="nome" className="rotulo">Nome do produto</label>
            <input id="nome" name="nome" required minLength={2} maxLength={80} defaultValue={produto?.nome ?? inicio?.nome} className="campo" placeholder="Ex.: Camisa Brasil 2026 · Anel Solitário Prata" autoFocus={!produto} />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-[1_1_200px] flex-col gap-2">
              <label htmlFor="categoria-escolha" className="rotulo">Categoria</label>
              <select id="categoria-escolha" value={categoria} onChange={(e) => setCategoria(e.target.value)} className="campo">
                {opcoes.map((c) => <option key={c} value={c}>{c}</option>)}
                <option value={NOVA}>+ Nova categoria…</option>
              </select>
              {categoria === NOVA && (
                <input
                  aria-label="Nome da nova categoria"
                  value={novaCategoria}
                  onChange={(e) => setNovaCategoria(e.target.value)}
                  maxLength={40}
                  required
                  autoFocus
                  className="campo"
                  placeholder="Ex.: Camisas de time"
                />
              )}
            </div>
            <div className="flex flex-[1_1_140px] flex-col gap-2">
              <label htmlFor="preco" className="rotulo">Preço (R$)</label>
              <input id="preco" name="preco" required inputMode="decimal" defaultValue={produto ? String(produto.preco).replace(".", ",") : (inicio?.preco ?? "")} className="campo" placeholder="89,90" />
            </div>
            <div className="flex flex-[1_1_140px] flex-col gap-2">
              <label htmlFor="cor" className="rotulo">Cor <span className="font-normal text-muted">(opcional)</span></label>
              <input id="cor" name="cor" defaultValue={produto?.cor ?? inicio?.cor ?? ""} className="campo" placeholder="Preto" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="descricao" className="rotulo">Descrição <span className="font-normal text-muted">(opcional)</span></label>
            <textarea id="descricao" name="descricao" rows={3} defaultValue={produto?.descricao ?? inicio?.descricao ?? ""} className="campo h-auto py-3" placeholder="Material, medidas, como usar…" />
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="visivel" defaultChecked={produto?.visivel ?? true} className="size-5 accent-[#111]" />
            Mostrar na vitrine
          </label>
        </section>

        <section className="cartao flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Estoque e etiqueta</h2>
              <p className="text-sm text-muted">O código de barras é o que você bipa na hora de vender.</p>
            </div>
            <div role="radiogroup" aria-label="O produto tem tamanhos?" className="flex rounded-[var(--raio)] border border-petal p-0.5 text-sm font-bold">
              {[
                { v: false, t: "Sem tamanho" },
                { v: true, t: "Com tamanhos" },
              ].map((o) => (
                <button
                  key={o.t}
                  type="button"
                  role="radio"
                  aria-checked={comTamanhos === o.v}
                  onClick={() => trocarModo(o.v)}
                  className={`h-9 rounded-[3px] px-3.5 ${comTamanhos === o.v ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                >
                  {o.t}
                </button>
              ))}
            </div>
          </div>

          {!comTamanhos ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end gap-3">
                {campoCodigo(unica, true)}
                <div className="flex w-28 flex-col gap-1">
                  <label htmlFor={`est-${unica.chave}`} className="rotulo">Quantidade</label>
                  <input id={`est-${unica.chave}`} type="number" min={0} max={999} value={unica.estoque} onChange={(e) => mudar(unica.chave, { estoque: Math.max(0, Number(e.target.value)) })} className="campo" />
                </div>
              </div>
              {unica.vendidos > 0 && <span className="text-xs text-muted">{unica.vendidos} já vendidos</span>}
              {leitor(unica)}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted uppercase">Grades prontas</span>
                <div className="flex flex-wrap gap-1.5">
                  {GRADES.map((g) => (
                    <button key={g.nome} type="button" onClick={() => aplicarGrade(g.tamanhos)} className="h-9 rounded-[var(--raio)] border border-petal bg-white px-3 text-[13px] font-semibold hover:border-ink">
                      {g.nome}
                    </button>
                  ))}
                </div>
              </div>
              {variantes.map((v) => (
                <div key={v.chave} className="flex flex-col gap-2 rounded-md bg-blush p-3">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="flex w-24 flex-col gap-1">
                      <label htmlFor={`tam-${v.chave}`} className="text-xs font-semibold">Tamanho</label>
                      <input id={`tam-${v.chave}`} value={v.tamanho} onChange={(e) => mudar(v.chave, { tamanho: e.target.value.toUpperCase() })} required className="campo h-11" placeholder="M / 42" />
                    </div>
                    {campoCodigo(v)}
                    <div className="flex w-20 flex-col gap-1">
                      <label htmlFor={`est-${v.chave}`} className="text-xs font-semibold">Qtd.</label>
                      <input id={`est-${v.chave}`} type="number" min={0} max={999} value={v.estoque} onChange={(e) => mudar(v.chave, { estoque: Math.max(0, Number(e.target.value)) })} className="campo h-11" />
                    </div>
                    {variantes.length > 1 && (
                      <button type="button" aria-label={`Remover tamanho ${v.tamanho}`} onClick={() => setVariantes((vs) => vs.filter((x) => x.chave !== v.chave))} className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-soft">
                        <IconeX tamanho={16} />
                      </button>
                    )}
                  </div>
                  {v.vendidos > 0 && <span className="text-xs text-muted">{v.vendidos} já vendidos neste tamanho</span>}
                  {leitor(v)}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setVariantes((vs) => [...vs, novaLinha()])}
                className="flex h-12 items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-ink text-sm font-bold uppercase"
              >
                <IconeMais tamanho={18} /> Adicionar tamanho
              </button>
            </>
          )}
        </section>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <section className="cartao flex flex-col gap-3">
          <h2 className="font-bold">Fotos</h2>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f, i) => (
              <div key={f} className="relative aspect-square overflow-hidden rounded-sm bg-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                <button type="button" aria-label={`Remover foto ${i + 1}`} onClick={() => setFotos((fs) => fs.filter((x) => x !== f))} className="absolute right-1 bottom-1 flex size-8 items-center justify-center rounded-sm bg-white text-ink">
                  <IconeX tamanho={14} />
                </button>
              </div>
            ))}
          </div>
          {fotos.length < 6 && (
            <div className="grid grid-cols-2 gap-2">
              <label className="btn-primario h-12 cursor-pointer px-3 text-[13px]">
                <IconeUpload />
                {enviando ? "Enviando…" : "Tirar foto"}
                <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={enviando} onChange={(e) => aoEscolherFotos(e.target.files)} />
              </label>
              <label className="btn-secundario h-12 cursor-pointer px-3 text-[13px]">
                Da galeria
                <input type="file" accept="image/*" multiple className="sr-only" disabled={enviando} onChange={(e) => aoEscolherFotos(e.target.files)} />
              </label>
            </div>
          )}
          {erroFoto && <p className="text-sm font-semibold text-[#C1121F]">{erroFoto}</p>}
          <p className="text-xs text-muted">A primeira foto aparece na vitrine e no WhatsApp. Sem foto, a vitrine mostra um desenho.</p>
        </section>
        <button name="depois" value="lista" disabled={salvando || enviando} className="btn-primario h-14 text-[15px]">
          {salvando ? "Salvando…" : produto ? "Salvar alterações" : "Salvar produto"}
        </button>
        {!produto && (
          <button name="depois" value="outro" disabled={salvando || enviando} className="btn-secundario h-14 text-[15px]">
            Salvar e cadastrar outro
          </button>
        )}
        <Link href="/painel/sacola" className="btn-suave">Cancelar</Link>
      </aside>
    </form>
  );
}
