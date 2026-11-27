"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Check, ScanBarcode, X } from "lucide-react";
import { toast } from "sonner";
import { LeitorCodigo } from "@/components/leitor-codigo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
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
  const [resultado, setResultado] = useState<string | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [salvando, iniciar] = useTransition();
  const itensRef = useRef<Item[]>([]);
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
    if (a.tipo === "erro") toast.error(a.texto);
    else toast.success(a.texto, { duration: 1800 });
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
    const id = (c: string) => `${c}-${i.codigo}`;
    return (
      <li key={i.codigo}>
        <Card size="sm" className={ok ? "" : "ring-2 ring-amber-400"}>
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2">
                <span className="font-mono text-muted-foreground">{i.codigo}</span>
                {!ok && <Badge variant="outline" className="border-amber-400 text-amber-700">falta nome ou preço</Badge>}
              </span>
              <span className="flex items-center gap-1">
                {idx > 0 && (
                  <Button type="button" variant="ghost" size="sm" className="h-8 normal-case" onClick={() => copiarDeCima(idx, lista)}>
                    Copiar de cima
                  </Button>
                )}
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Tirar ${i.codigo} da lista`} onClick={() => tirar(i.codigo)}>
                  <X />
                </Button>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex min-w-0 flex-[3_1_220px] flex-col gap-1">
                <Label htmlFor={id("nome")} className="text-xs">Nome</Label>
                <Input id={id("nome")} value={i.nome} maxLength={80} onChange={(e) => mudar(i.codigo, { nome: e.target.value })} placeholder="Ex.: Brinco Argola Dourada" />
              </div>
              <div className="flex w-28 flex-col gap-1">
                <Label htmlFor={id("preco")} className="text-xs">Preço (R$)</Label>
                <Input id={id("preco")} value={i.preco} inputMode="decimal" onChange={(e) => mudar(i.codigo, { preco: e.target.value })} placeholder="59,90" />
              </div>
              <div className="flex min-w-0 flex-[1_1_150px] flex-col gap-1">
                <Label htmlFor={id("cat")} className="text-xs">Categoria</Label>
                <Input id={id("cat")} value={i.categoria} maxLength={40} list="categorias-loja" onChange={(e) => mudar(i.codigo, { categoria: e.target.value })} />
              </div>
              <div className="flex w-20 flex-col gap-1">
                <Label htmlFor={id("tam")} className="text-xs">Tam.</Label>
                <Input id={id("tam")} value={i.tamanho} maxLength={20} onChange={(e) => mudar(i.codigo, { tamanho: e.target.value.toUpperCase() })} placeholder="—" />
              </div>
              <div className="flex w-20 flex-col gap-1">
                <Label htmlFor={id("qtd")} className="text-xs">Qtd.</Label>
                <Input id={id("qtd")} type="number" min={1} max={999} value={i.quantidade} onChange={(e) => mudar(i.codigo, { quantidade: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })} />
              </div>
            </div>
          </CardContent>
        </Card>
      </li>
    );
  };

  const total = prontos.length + somaveis.length;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <datalist id="categorias-loja">
        {categorias.map((c) => <option key={c} value={c} />)}
      </datalist>

      {/* Coluna do leitor */}
      <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:sticky lg:top-6">
        {sacolas.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sacola">Sacola (fornecedor)</Label>
            <NativeSelect id="sacola" value={sacola} onChange={(e) => setSacola(e.target.value)} className="w-full">
              {sacolas.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </NativeSelect>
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
          <Label htmlFor="codigo-manual" className="sr-only">Código de barras</Label>
          <Input
            id="codigo-manual"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Digite ou use o leitor USB"
            className="h-12"
          />
          <Button className="h-12">
            <ScanBarcode /> Bipar
          </Button>
        </form>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase">Valores para os próximos</CardTitle>
            <CardDescription>Cada etiqueta nova já entra com esses valores.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex gap-2">
              <div className="flex w-32 flex-col gap-1">
                <Label htmlFor="preco-padrao" className="text-xs">Preço (R$)</Label>
                <Input id="preco-padrao" value={precoPadrao} inputMode="decimal" onChange={(e) => setPrecoPadrao(e.target.value)} placeholder="59,90" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="cat-padrao" className="text-xs">Categoria</Label>
                <Input id="cat-padrao" value={categoriaPadrao} list="categorias-loja" maxLength={40} onChange={(e) => setCategoriaPadrao(e.target.value)} />
              </div>
            </div>
            {novos.length > 0 && (
              <Button type="button" variant="link" className="h-auto self-start p-0 normal-case" onClick={aplicarPadraoATodos}>
                Aplicar a todos da lista (preço só onde estiver vazio)
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Coluna da lista */}
      <section className="flex min-w-0 flex-[2_1_480px] flex-col gap-5">
        <div className="grid grid-cols-3 gap-2">
          {[
            { r: "Etiquetas", v: unidades },
            { r: "Novos", v: novos.length },
            { r: "Já cadastrados", v: existentes.length },
          ].map((n) => (
            <Card key={n.r} size="sm">
              <CardContent className="flex flex-col">
                <span className="text-xs font-semibold text-muted-foreground uppercase">{n.r}</span>
                <span className="font-heading text-3xl font-extrabold">{n.v}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {resultado && (
          <Alert variant={resultado.startsWith("Pronto") ? "default" : "destructive"} className={resultado.startsWith("Pronto") ? "border-emerald-600 bg-emerald-50 text-emerald-900" : ""}>
            {resultado.startsWith("Pronto") && <Check />}
            <AlertDescription className="text-current">
              <span>
                {resultado}{" "}
                {resultado.startsWith("Pronto") && (
                  <Link href={`/painel/sacola${sacola ? `?sacola=${sacola}` : ""}`} className="font-semibold underline">Ver na sacola</Link>
                )}
              </span>
            </AlertDescription>
          </Alert>
        )}

        {itens.length === 0 ? (
          <Card className="border-dashed text-center ring-0 outline-1 outline-dashed outline-border">
            <CardContent className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              <ScanBarcode className="size-8" />
              <p>Abra a câmera e bipe a primeira etiqueta.</p>
              <p className="text-sm">Dica: mesmo nome, preço e categoria com tamanhos diferentes viram <strong>um produto só</strong> com vários tamanhos.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {novos.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-bold uppercase">Novos · complete nome e preço</h2>
                  <Badge variant="secondary">{prontos.length} de {novos.length} prontos</Badge>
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
                      <li key={i.codigo}>
                        <Card size="sm">
                          <CardContent className="flex items-center gap-3 text-sm">
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate font-semibold">{comTamanho(e.nome, e.tamanho)}</span>
                              {e.sacolaAberta ? (
                                <span className="text-xs text-muted-foreground">Estoque {e.estoque} → <strong className="text-foreground">{e.estoque + i.quantidade}</strong></span>
                              ) : (
                                <span className="text-xs font-semibold text-amber-700">
                                  Está na sacola fechada “{e.sacola}”. Não entra nesta sacola: use outra etiqueta ou cadastre à parte.
                                </span>
                              )}
                            </span>
                            <Badge>+{i.quantidade}</Badge>
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Tirar ${i.codigo} da lista`} onClick={() => tirar(i.codigo)}>
                              <X />
                            </Button>
                          </CardContent>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {consultando > 0 && <p className="text-sm text-muted-foreground">Conferindo {consultando} {consultando === 1 ? "código" : "códigos"}…</p>}

            <Card className="sticky bottom-24 z-10 shadow-lg ring-foreground lg:bottom-4">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Checkbox id="visivel-lote" checked={visivel} onCheckedChange={(v) => setVisivel(v === true)} />
                  <Label htmlFor="visivel-lote" className="font-normal">Mostrar os novos na vitrine (dá para pôr fotos depois)</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="lg" className="flex-1" onClick={salvar} disabled={salvando || consultando > 0 || total === 0}>
                    <Check />
                    {salvando ? "Salvando…" : `Salvar ${total} ${total === 1 ? "item" : "itens"}`}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => window.confirm("Apagar a lista bipada? O que já foi salvo continua salvo.") && setItens([])}
                  >
                    Limpar lista
                  </Button>
                </div>
                {novos.length > prontos.length && (
                  <span className="text-xs text-muted-foreground">
                    {novos.length - prontos.length} sem nome ou preço {novos.length - prontos.length === 1 ? "fica" : "ficam"} na lista para depois.
                  </span>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
