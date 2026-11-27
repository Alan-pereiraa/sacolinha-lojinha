import type { Metadata } from "next";
import Link from "next/link";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { SEGMENTOS, categoriasDaLoja, segmentoDaLoja, type Produto } from "@/lib/tipos";
import { ehUnico, ordenarTamanhos, temTamanhos } from "@/lib/tamanhos";
import { IconeCodigo } from "@/components/icones";
import { FormProduto, type InicioProduto } from "../form-produto";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/aviso";

export const metadata: Metadata = { title: "Cadastrar produto" };

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function NovoProdutoPage({ searchParams }: PageProps<"/painel/produtos/novo">) {
  const sp = await searchParams;
  const { supabase, loja } = await getMinhaLoja();
  const sacolas = await getSacolasAbertas(loja.id);
  const copiar = texto(sp.copiar);
  const salvo = texto(sp.salvo);
  let sacolaInicial = texto(sp.sacola);

  // Duplicar: tudo igual, menos os códigos de barras (cada etiqueta é única)
  let inicio: InicioProduto | undefined;
  if (copiar) {
    const { data } = await supabase.from("produtos").select("*, variantes(*)").eq("id", copiar).eq("loja_id", loja.id).maybeSingle();
    const p = data as Produto | null;
    if (p) {
      const com = temTamanhos(p.variantes);
      inicio = {
        nome: p.nome,
        categoria: p.categoria,
        preco: String(p.preco).replace(".", ","),
        cor: p.cor ?? "",
        descricao: p.descricao ?? "",
        fotos: p.fotos,
        comTamanhos: com,
        tamanhos: com ? ordenarTamanhos((p.variantes ?? []).filter((v) => !ehUnico(v.tamanho))).map((v) => v.tamanho) : undefined,
      };
      if (!sacolaInicial && p.sacola_id) sacolaInicial = p.sacola_id;
    }
  } else if (salvo) {
    // "Salvar e cadastrar outro": mantém categoria, preço e o tipo (com ou sem tamanho)
    inicio = { categoria: texto(sp.categoria), preco: texto(sp.preco), comTamanhos: sp.tam === "1" };
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="titulo text-4xl">{copiar ? "Duplicar produto" : "Cadastrar produto"}</h1>
        <Button asChild variant="outline" className="h-11"><Link href={`/painel/produtos/bipar${sacolaInicial ? `?sacola=${sacolaInicial}` : ""}`}>
          <IconeCodigo tamanho={18} /> Bipar vários de uma vez
        </Link></Button>
      </header>
      {salvo && (
        <Aviso tipo="ok">
          “{salvo}” salvo! Já pode cadastrar o próximo.
        </Aviso>
      )}
      {copiar && <p className="text-sm text-muted-foreground">Mude o que for diferente (cor, tamanhos…) e bipe a etiqueta do novo produto.</p>}
      <FormProduto
        // novo formulário a cada cadastro (limpa fotos e códigos do anterior)
        key={texto(sp.n) ?? copiar ?? "novo"}
        lojaId={loja.id}
        inicio={inicio}
        codigoInicial={texto(sp.codigo)}
        sacolas={sacolas}
        sacolaInicial={sacolaInicial}
        categorias={categoriasDaLoja(loja)}
        segmentoComTamanhos={SEGMENTOS[segmentoDaLoja(loja)].tamanhos}
      />
    </>
  );
}
