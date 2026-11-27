import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { SEGMENTOS, categoriasDaLoja, segmentoDaLoja, type Produto } from "@/lib/tipos";
import { excluirProduto } from "../../actions";
import { FormProduto } from "../form-produto";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Editar produto" };

export default async function EditarProdutoPage({ params }: PageProps<"/painel/produtos/[id]">) {
  const { id } = await params;
  const { supabase, loja } = await getMinhaLoja();
  const { data } = await supabase.from("produtos").select("*, variantes(*)").eq("id", id).eq("loja_id", loja.id).maybeSingle();
  if (!data) notFound();
  const sacolas = await getSacolasAbertas(loja.id);
  const produto = data as Produto;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="titulo text-4xl">Editar {produto.nome}</h1>
        <Button asChild variant="outline" className="h-11"><Link href={`/painel/produtos/novo?copiar=${produto.id}`}>
          Duplicar produto
        </Link></Button>
      </header>
      <FormProduto
        lojaId={loja.id}
        produto={produto}
        sacolas={sacolas}
        categorias={categoriasDaLoja(loja)}
        segmentoComTamanhos={SEGMENTOS[segmentoDaLoja(loja)].tamanhos}
      />
      <details className="cartao">
        <summary className="cursor-pointer font-bold">Excluir produto</summary>
        <form action={excluirProduto.bind(null, produto.id)} className="mt-3 flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Se o produto já teve vendas, ele só é escondido para manter o histórico.</p>
          <Button >Sim, excluir</Button>
        </form>
      </details>
    </>
  );
}
