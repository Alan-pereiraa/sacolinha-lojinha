import type { Metadata } from "next";
import Link from "next/link";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { categoriasDaLoja, nomeDaSacola } from "@/lib/tipos";
import { Bipagem } from "./bipagem";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Bipar a sacola" };

export default async function BiparPage({ searchParams }: PageProps<"/painel/produtos/bipar">) {
  const { sacola } = await searchParams;
  const { loja } = await getMinhaLoja();
  const sacolas = await getSacolasAbertas(loja.id);
  return (
    <>
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="titulo text-4xl">Bipar a sacola inteira</h1>
          <Button asChild variant="outline" className="h-11"><Link href={`/painel/produtos/novo${typeof sacola === "string" ? `?sacola=${sacola}` : ""}`}>
            Cadastrar um por um
          </Link></Button>
        </div>
        <p className="max-w-2xl text-muted-foreground">
          Bipe todas as etiquetas, uma atrás da outra. Depois complete nome e preço numa lista e salve tudo de uma vez.
          Etiqueta repetida soma na quantidade; produto já cadastrado ganha estoque.
        </p>
      </header>
      <Bipagem
        lojaId={loja.id}
        sacolas={sacolas.map((s) => ({ id: s.id, nome: nomeDaSacola(s) }))}
        sacolaInicial={typeof sacola === "string" ? sacola : undefined}
        categorias={categoriasDaLoja(loja)}
      />
    </>
  );
}
