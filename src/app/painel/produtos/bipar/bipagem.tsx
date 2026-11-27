"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { LeitorCodigo } from "@/components/leitor-codigo";
import { IconeCheck, IconeCodigo, IconeX } from "@/components/icones";
import { comTamanho } from "@/lib/tamanhos";
import { consultarCodigos, salvarBipagem, type SituacaoCodigo } from "../../actions";

type Item = {
  codigo: string;
  quantidade: number;
  /** "consultando" até o servidor dizer se o código é novo ou já existe */
  situacao: "consultando" | SituacaoCodigo;
  nome: string;
  preco: string;
  categoria: string;
  tamanho: string;
};

type Guardado = { itens: Item[]; sacola: string; preco: string; categoria: string };

const completo = (i: Item) => i.nome.trim().length >= 2 && /\d/.test(i.preco) && i.categoria.trim().length > 0;
const novo = (i: Item) => i.situacao !== "consultando" && i.situacao.tipo === "novo";
const existente = (i: Item) => (i.situacao !== "consultando" && i.situacao.tipo === "existente" ? i.situacao : null);

export function Bipagem({
  lojaId,
  sacolas,
  sacolaInicial,
  categorias,
}: {
  lojaId: string;
  sacolas: { id: string; nome: string }[];
  sacolaInicial?: string;
  categorias: string[];
}) {
  const chave = `sacolinha:bipagem:${lojaId}`;
  const [itens, setItens] = useState<Item[]>([]);
  const [sacola, setSacola] = useState(sacolas.some((s) => s.id === sacolaInicial) ? sacolaInicial! : (sacolas[0]?.id ?? ""));
  const [precoPadrao, setPrecoPadrao] = useState("");
  const [categoriaPadrao, setCategoriaPadrao] = useState(categorias[0] ?? "Outros");
  const [visivel, setVisivel] = useState(true);
  const [digitado, setDigitado] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [resultado, setResultado] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [salvando, iniciar] = useTransition();
  const itensRef = useRef<Item[]>([]);
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const padroes = useRef({ preco: "", categoria: categoriaPadrao });

  useEffect(() => {
    itensRef.current = itens;
  }, [itens]);
  useEffect(() => {
    padroes.current = { preco: precoPadrao, categoria: categoriaPadrao };
  }, [precoPadrao, categoriaPadrao]);

  // A lista fica guardada no aparelho: dá para fechar a tela e continuar depois
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(chave) ?? "null") as Guardado | null;
      if (g?.itens?.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega o que ficou salvo no aparelho
        setItens(g.itens);
        if (g.preco) setPrecoPadrao(g.preco);
        if (g.categoria) setCategoriaPadrao(g.categoria);
        if (g.sacola && sacolas.some((s) => s.id === g.sacola)) setSacola(g.sacola);
        // confere de novo quem ainda estava sem resposta
        const pendentes = g.itens.filter((i) => i.situacao === "consultando").map((i) => i.codigo);
        if (pendentes.length) consultar(pendentes);
      }
    } catch {
      /* lista antiga ilegível: começa do zero */
    }
    setCarregado(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!carregado) return;
    const g: Guardado = { itens, sacola, preco: precoPadrao, categoria: categoriaPadrao };
    if (itens.length) localStorage.setItem(chave, JSON.stringify(g));
    else localStorage.removeItem(chave);
  }, [itens, sacola, precoPadrao, categoriaPadrao, carregado, chave]);

  const avisar = useCallback((a: { tipo: "ok" | "erro"; texto: string }) => {
    setAviso(a);
    clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), 2200);
  }, []);

  async function consultar(codigos: string[]) {
    try {
      const respostas = await consultarCodigos(codigos);
      setItens((lista) =>
        lista.map((i) => {
          const r = respostas.find((x) => x.codigo === i.codigo);
          return r ? { ...i, situacao: r } : i;
        }),
      );
    } catch {
      avisar({ tipo: "erro", texto: "Sem conexão para conferir o código. Tente de novo." });
    }
  }

  const bipar = useCallback(
    (bruto: string) => {
      const codigo = bruto.trim();
      if (!codigo || codigo.length > 64) return;
      setResultado(null);
      const ja = itensRef.current.find((i) => i.codigo === codigo);
      if (ja) {
        setItens((l) => l.map((i) => (i.codigo === codigo ? { ...i, quantidade: Math.min(999, i.quantidade + 1) } : i)));
        avisar({ tipo: "ok", texto: `+1 · ${codigo} (${ja.quantidade + 1} un.)` });
        return;
      }
      const item: Item = {
        codigo,
        quantidade: 1,
        situacao: "consultando",
        nome: "",
        preco: padroes.current.preco,
        categoria: padroes.current.categoria,
        tamanho: "",
      };
      setItens((l) => [item, ...l]);
      avisar({ tipo: "ok", texto: `Bipado: ${codigo}` });
      consultar([codigo]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [avisar],
  );

  const mudar = (codigo: string, campo: Partial<Item>) => setItens((l) => l.map((i) => (i.codigo === codigo ? { ...i, ...campo } : i)));
  const tirar = (codigo: string) => setItens((l) => l.filter((i) => i.codigo !== codigo));

  /** Copia nome, preço e categoria da linha de cima (útil para os tamanhos do mesmo produto). */
  function copiarDeCima(idx: number, lista: Item[]) {
    const acima = lista[idx - 1];
    if (!acima) return;
    mudar(lista[idx].codigo, { nome: acima.nome, preco: acima.preco, categoria: acima.categoria });
  }

  const novos = itens.filter(novo);
  const existentes = itens.filter((i) => existente(i));
  const consultando = itens.filter((i) => i.situacao === "consultando").length;
  const prontos = novos.filter(completo);
  const somaveis = existentes.filter((i) => existente(i)!.sacolaAberta);
  const unidades = itens.reduce((a, i) => a + i.quantidade, 0);

  function aplicarPadraoATodos() {
    setItens((l) =>
      l.map((i) =>
        novo(i)
          ? { ...i, preco: i.preco.trim() ? i.preco : precoPadrao, categoria: categoriaPadrao || i.categoria }
          : i,
      ),
    );
  }

  function salvar() {
    setResultado(null);
    iniciar(async () => {
      const r = await salvarBipagem({
        sacola_id: sacola || undefined,
        visivel,
        novos: prontos.map((i) => ({
          codigo: i.codigo,
          quantidade: i.quantidade,
          nome: i.nome,
          preco: i.preco,
          categoria: i.categoria,
          tamanho: i.tamanho,
        })),
        somar: somaveis.map((i) => ({ variante_id: existente(i)!.variante_id, quantidade: i.quantidade })),
      });
      if ("erro" in r) {
        avisar({ tipo: "erro", texto: r.erro ?? "Não deu certo." });
        setResultado(r.erro ?? null);
        return;
      }
      const salvos = new Set([...prontos, ...somaveis].map((i) => i.codigo));
      setItens((l) => l.filter((i) => !salvos.has(i.codigo)));
      const partes = [
        r.produtos ? `${r.produtos} ${r.produtos === 1 ? "produto cadastrado" : "produtos cadastrados"} (${r.unidades} un.)` : "",
        r.somados ? `${r.somados} un. somadas ao estoque` : "",
      ].filter(Boolean);
      setResultado(`Pronto! ${partes.join(" e ")}.`);
    });
  }

  const linhaNova = (i: Item, idx: number, lista: Item[]) => {
    const ok = completo(i);
    return (
      <li key={i.codigo} className={`flex flex-col gap-2 rounded-md border bg-white p-3 ${ok ? "border-petal" : "border-[#E0B400]"}`}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono text-muted">{i.codigo}</span>
          <span className="flex items-center gap-1">
            {idx > 0 && (
              <button type="button" onClick={() => copiarDeCima(idx, lista)} className="h-8 rounded-sm px-2 font-semibold text-muted hover:bg-soft hover:text-ink">
                Copiar de cima
              </button>
            )}
            <button type="button" aria-label={`Tirar ${i.codigo} da lista`} onClick={() => tirar(i.codigo)} className="flex size-8 items-center justify-center rounded-sm text-muted hover:bg-soft hover:text-ink">
              <IconeX tamanho={14} />
            </button>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex min-w-0 flex-[3_1_220px] flex-col gap-1">
            <span className="text-xs font-semibold">Nome</span>
            <input value={i.nome} maxLength={80} onChange={(e) => mudar(i.codigo, { nome: e.target.value })} className="campo h-11" placeholder="Ex.: Brinco Argola Dourada" />
          </label>
          <label className="flex w-28 flex-col gap-1">
            <span className="text-xs font-semibold">Preço (R$)</span>
            <input value={i.preco} inputMode="decimal" onChange={(e) => mudar(i.codigo, { preco: e.target.value })} className="campo h-11" placeholder="59,90" />
          </label>
          <label className="flex min-w-0 flex-[1_1_150px] flex-col gap-1">
            <span className="text-xs font-semibold">Categoria</span>
            <input value={i.categoria} maxLength={40} list="categorias-loja" onChange={(e) => mudar(i.codigo, { categoria: e.target.value })} className="campo h-11" />
          </label>
          <label className="flex w-20 flex-col gap-1">
            <span className="text-xs font-semibold">Tam.</span>
            <input value={i.tamanho} maxLength={20} onChange={(e) => mudar(i.codigo, { tamanho: e.target.value.toUpperCase() })} className="campo h-11" placeholder="—" />
          </label>
          <label className="flex w-20 flex-col gap-1">
            <span className="text-xs font-semibold">Qtd.</span>
            <input type="number" min={1} max={999} value={i.quantidade} onChange={(e) => mudar(i.codigo, { quantidade: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })} className="campo h-11" />
          </label>
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-wrap items-start gap-6">
      <datalist id="categorias-loja">
        {categorias.map((c) => <option key={c} value={c} />)}
      </datalist>

      {/* Coluna do leitor */}
      <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:sticky lg:top-6">
        {sacolas.length > 1 && (
          <div className="flex flex-col gap-2">
            <label htmlFor="sacola" className="rotulo">Sacola (fornecedor)</label>
            <select id="sacola" value={sacola} onChange={(e) => setSacola(e.target.value)} className="campo">
              {sacolas.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
        )}
        <LeitorCodigo className="h-64" onLeitura={bipar} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            bipar(digitado);
            setDigitado("");
          }}
          className="flex gap-2"
        >
          <label htmlFor="codigo-manual" className="sr-only">Código de barras</label>
          <input
            id="codigo-manual"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Digite ou use o leitor USB"
            className="campo h-12"
          />
          <button className="btn-primario h-12 shrink-0 px-4">
            <IconeCodigo tamanho={18} /> Bipar
          </button>
        </form>
        <p aria-live="polite" className={`min-h-6 text-sm font-semibold ${aviso?.tipo === "erro" ? "text-[#C1121F]" : "text-[#0B6B3A]"}`}>
          {aviso?.texto}
        </p>

        <div className="cartao flex flex-col gap-3 p-4">
          <h2 className="text-sm font-bold uppercase">Valores para os próximos</h2>
          <div className="flex gap-2">
            <label className="flex w-32 flex-col gap-1">
              <span className="text-xs font-semibold">Preço (R$)</span>
              <input value={precoPadrao} inputMode="decimal" onChange={(e) => setPrecoPadrao(e.target.value)} className="campo h-11" placeholder="59,90" />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-xs font-semibold">Categoria</span>
              <input value={categoriaPadrao} list="categorias-loja" maxLength={40} onChange={(e) => setCategoriaPadrao(e.target.value)} className="campo h-11" />
            </label>
          </div>
          {novos.length > 0 && (
            <button type="button" onClick={aplicarPadraoATodos} className="self-start text-[13px] font-semibold underline">
              Aplicar a todos da lista (preço só onde estiver vazio)
            </button>
          )}
        </div>
      </section>

      {/* Coluna da lista */}
      <section className="flex min-w-0 flex-[2_1_480px] flex-col gap-5">
        <div className="grid grid-cols-3 gap-2">
          {[
            { r: "Etiquetas", v: unidades },
            { r: "Novos", v: novos.length },
            { r: "Já cadastrados", v: existentes.length },
          ].map((n) => (
            <div key={n.r} className="cartao flex flex-col p-4">
              <span className="text-xs font-semibold text-muted uppercase">{n.r}</span>
              <span className="font-esportiva text-3xl font-extrabold">{n.v}</span>
            </div>
          ))}
        </div>

        {resultado && (
          <p role="status" className={`rounded-md border px-4 py-3 text-sm font-semibold ${resultado.startsWith("Pronto") ? "border-[#0B6B3A] bg-[#E9F6EE] text-[#0B4D2A]" : "border-[#C1121F] bg-[#FDECEC] text-[#8A0F17]"}`}>
            {resultado}{" "}
            {resultado.startsWith("Pronto") && (
              <Link href={`/painel/sacola${sacola ? `?sacola=${sacola}` : ""}`} className="underline">Ver na sacola</Link>
            )}
          </p>
        )}

        {itens.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-md border-[1.5px] border-dashed border-petal bg-white p-10 text-center text-muted">
            <IconeCodigo tamanho={32} />
            <p>Abra a câmera e bipe a primeira etiqueta.</p>
            <p className="text-sm">Dica: mesmo nome, preço e categoria com tamanhos diferentes viram <strong>um produto só</strong> com vários tamanhos.</p>
          </div>
        ) : (
          <>
            {novos.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-bold uppercase">Novos · complete nome e preço</h2>
                  <span className="text-xs text-muted">{prontos.length} de {novos.length} prontos</span>
                </div>
                <ul className="flex flex-col gap-2">{novos.map((i, idx) => linhaNova(i, idx, novos))}</ul>
              </div>
            )}

            {existentes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-bold uppercase">Já cadastrados · somar ao estoque</h2>
                <ul className="flex flex-col gap-1.5">
                  {existentes.map((i) => {
                    const e = existente(i)!;
                    return (
                      <li key={i.codigo} className="flex items-center gap-3 rounded-md border border-petal bg-white px-3 py-2 text-sm">
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-semibold">{comTamanho(e.nome, e.tamanho)}</span>
                          {e.sacolaAberta ? (
                            <span className="text-xs text-muted">Estoque {e.estoque} → <strong className="text-ink">{e.estoque + i.quantidade}</strong></span>
                          ) : (
                            <span className="text-xs font-semibold text-[#8A6A00]">
                              Está na sacola fechada “{e.sacola}”. Não entra nesta sacola: use outra etiqueta ou cadastre à parte.
                            </span>
                          )}
                        </span>
                        <span className="font-bold">+{i.quantidade}</span>
                        <button type="button" aria-label={`Tirar ${i.codigo} da lista`} onClick={() => tirar(i.codigo)} className="flex size-8 items-center justify-center rounded-sm text-muted hover:bg-soft hover:text-ink">
                          <IconeX tamanho={14} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {consultando > 0 && <p className="text-sm text-muted">Conferindo {consultando} {consultando === 1 ? "código" : "códigos"}…</p>}

            <div className="sticky bottom-24 z-10 flex flex-col gap-2 rounded-md border border-ink bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)] lg:bottom-4">
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} className="size-5 accent-[#111]" />
                Mostrar os novos na vitrine (dá para pôr fotos depois)
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={salvar}
                  disabled={salvando || consultando > 0 || prontos.length + somaveis.length === 0}
                  className="btn-primario h-13 flex-1"
                >
                  <IconeCheck tamanho={18} />
                  {salvando ? "Salvando…" : `Salvar ${prontos.length + somaveis.length} ${prontos.length + somaveis.length === 1 ? "item" : "itens"}`}
                </button>
                <button
                  type="button"
                  onClick={() => window.confirm("Apagar a lista bipada? O que já foi salvo continua salvo.") && setItens([])}
                  className="btn-secundario h-13"
                >
                  Limpar lista
                </button>
              </div>
              {novos.length > prontos.length && (
                <span className="text-xs text-muted">
                  {novos.length - prontos.length} sem nome ou preço {novos.length - prontos.length === 1 ? "fica" : "ficam"} na lista para depois.
                </span>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
