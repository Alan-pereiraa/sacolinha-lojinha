"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Camera, ImagePlus, Plus, ScanBarcode, X } from "lucide-react";
import { salvarProduto } from "../actions";
import { nomeCategoria, nomeDaSacola, type Produto, type SacolaComEmpresa } from "@/lib/tipos";
import { GRADES, TAMANHO_UNICO, ehUnico, ordenarTamanhos, temTamanhos } from "@/lib/tamanhos";
import { enviarFoto } from "@/lib/upload";
import { LeitorCodigo } from "@/components/leitor-codigo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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

  const campoCodigo = (v: LinhaVariante) => (
    <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
      <Label htmlFor={`cod-${v.chave}`}>Código de barras</Label>
      <div className="flex gap-1.5">
        <Input
          id={`cod-${v.chave}`}
          value={v.codigo_barras}
          onChange={(e) => mudar(v.chave, { codigo_barras: e.target.value.trim() })}
          inputMode="numeric"
          placeholder="789…"
        />
        <Button
          type="button"
          size="icon"
          aria-label="Ler código com a câmera"
          aria-pressed={lendoLinha === v.chave}
          onClick={() => setLendoLinha(lendoLinha === v.chave ? null : v.chave)}
        >
          <ScanBarcode />
        </Button>
      </div>
    </div>
  );

  const campoQuantidade = (v: LinhaVariante) => (
    <div className="flex w-24 flex-col gap-1.5">
      <Label htmlFor={`est-${v.chave}`}>Quantidade</Label>
      <Input
        id={`est-${v.chave}`}
        type="number"
        min={0}
        max={999}
        value={v.estoque}
        onChange={(e) => mudar(v.chave, { estoque: Math.max(0, Number(e.target.value)) })}
      />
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
        {estado?.erro && (
          <Alert variant="destructive">
            <AlertDescription>{estado.erro}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Dados do produto</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {podeEscolherSacola && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sacola_id">Sacola (fornecedor)</Label>
                <NativeSelect
                  id="sacola_id"
                  name="sacola_id"
                  required
                  className="w-full"
                  defaultValue={sacolas.some((s) => s.id === sacolaAtual) ? (sacolaAtual ?? "") : ""}
                >
                  <option value="" disabled>Escolha a sacola</option>
                  {sacolas.map((s) => (
                    <option key={s.id} value={s.id}>{nomeDaSacola(s)} · {Number(s.percentual_lucro)}% de lucro</option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {!podeEscolherSacola && sacolas.length === 1 && !produto && <input type="hidden" name="sacola_id" value={sacolas[0].id} />}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nome">Nome do produto</Label>
              <Input id="nome" name="nome" required minLength={2} maxLength={80} defaultValue={produto?.nome ?? inicio?.nome} placeholder="Ex.: Camisa Brasil 2026 · Anel Solitário Prata" autoFocus={!produto} />
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                <Label htmlFor="categoria-escolha">Categoria</Label>
                <NativeSelect id="categoria-escolha" value={categoria} onChange={(e) => setCategoria(e.target.value)} className="w-full">
                  {opcoes.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value={NOVA}>+ Nova categoria…</option>
                </NativeSelect>
                {categoria === NOVA && (
                  <Input
                    aria-label="Nome da nova categoria"
                    value={novaCategoria}
                    onChange={(e) => setNovaCategoria(e.target.value)}
                    maxLength={40}
                    required
                    autoFocus
                    placeholder="Ex.: Camisas de time"
                  />
                )}
              </div>
              <div className="flex flex-[1_1_140px] flex-col gap-1.5">
                <Label htmlFor="preco">Preço (R$)</Label>
                <Input id="preco" name="preco" required inputMode="decimal" defaultValue={produto ? String(produto.preco).replace(".", ",") : (inicio?.preco ?? "")} placeholder="89,90" />
              </div>
              <div className="flex flex-[1_1_140px] flex-col gap-1.5">
                <Label htmlFor="cor">Cor <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="cor" name="cor" defaultValue={produto?.cor ?? inicio?.cor ?? ""} placeholder="Preto" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="descricao">Descrição <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Textarea id="descricao" name="descricao" rows={3} defaultValue={produto?.descricao ?? inicio?.descricao ?? ""} placeholder="Material, medidas, como usar…" />
            </div>
            <div className="flex items-center gap-2.5">
              <Checkbox id="visivel" name="visivel" defaultChecked={produto?.visivel ?? true} />
              <Label htmlFor="visivel" className="font-normal">Mostrar na vitrine</Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Estoque e etiqueta</CardTitle>
            <CardDescription>O código de barras é o que você bipa na hora de vender.</CardDescription>
            <CardAction>
              <ToggleGroup
                type="single"
                variant="outline"
                aria-label="O produto tem tamanhos?"
                value={comTamanhos ? "com" : "sem"}
                onValueChange={(v) => v && trocarModo(v === "com")}
              >
                <ToggleGroupItem value="sem" className="h-9 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Sem tamanho</ToggleGroupItem>
                <ToggleGroupItem value="com" className="h-9 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Com tamanhos</ToggleGroupItem>
              </ToggleGroup>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {!comTamanhos ? (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  {campoCodigo(unica)}
                  {campoQuantidade(unica)}
                </div>
                {unica.vendidos > 0 && <span className="text-xs text-muted-foreground">{unica.vendidos} já vendidos</span>}
                {leitor(unica)}
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">Grades prontas</span>
                  <div className="flex flex-wrap gap-1.5">
                    {GRADES.map((g) => (
                      <Button key={g.nome} type="button" variant="outline" size="sm" className="border-border normal-case" onClick={() => aplicarGrade(g.tamanhos)}>
                        {g.nome}
                      </Button>
                    ))}
                  </div>
                </div>
                {variantes.map((v) => (
                  <div key={v.chave} className="flex flex-col gap-2 rounded-lg bg-muted p-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="flex w-24 flex-col gap-1.5">
                        <Label htmlFor={`tam-${v.chave}`}>Tamanho</Label>
                        <Input id={`tam-${v.chave}`} value={v.tamanho} onChange={(e) => mudar(v.chave, { tamanho: e.target.value.toUpperCase() })} required placeholder="M / 42" />
                      </div>
                      {campoCodigo(v)}
                      {campoQuantidade(v)}
                      {variantes.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remover tamanho ${v.tamanho}`} onClick={() => setVariantes((vs) => vs.filter((x) => x.chave !== v.chave))}>
                          <X />
                        </Button>
                      )}
                    </div>
                    {v.vendidos > 0 && <span className="text-xs text-muted-foreground">{v.vendidos} já vendidos neste tamanho</span>}
                    {leitor(v)}
                  </div>
                ))}
                <Button type="button" variant="outline" className="border-dashed" onClick={() => setVariantes((vs) => [...vs, novaLinha()])}>
                  <Plus /> Adicionar tamanho
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Fotos</CardTitle>
            <CardDescription>A primeira aparece na vitrine e no WhatsApp. Sem foto, a vitrine mostra um desenho.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {fotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {fotos.map((f, i) => (
                  <div key={f} className="relative aspect-square overflow-hidden rounded-md bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                    <Button type="button" variant="secondary" size="icon-sm" aria-label={`Remover foto ${i + 1}`} onClick={() => setFotos((fs) => fs.filter((x) => x !== f))} className="absolute right-1 bottom-1 bg-card">
                      <X />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {fotos.length < 6 && (
              <div className="grid grid-cols-2 gap-2">
                <Button asChild>
                  <label className="cursor-pointer">
                    <Camera />
                    {enviando ? "Enviando…" : "Tirar foto"}
                    <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={enviando} onChange={(e) => aoEscolherFotos(e.target.files)} />
                  </label>
                </Button>
                <Button asChild variant="outline">
                  <label className="cursor-pointer">
                    <ImagePlus />
                    Da galeria
                    <input type="file" accept="image/*" multiple className="sr-only" disabled={enviando} onChange={(e) => aoEscolherFotos(e.target.files)} />
                  </label>
                </Button>
              </div>
            )}
            {erroFoto && <p className="text-sm font-semibold text-destructive">{erroFoto}</p>}
          </CardContent>
        </Card>
        <Button size="lg" name="depois" value="lista" disabled={salvando || enviando}>
          {salvando ? "Salvando…" : produto ? "Salvar alterações" : "Salvar produto"}
        </Button>
        {!produto && (
          <Button size="lg" variant="outline" name="depois" value="outro" disabled={salvando || enviando}>
            Salvar e cadastrar outro
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link href="/painel/sacola">Cancelar</Link>
        </Button>
      </aside>
    </form>
  );
}
