import type { Metadata } from "next";
import Link from "next/link";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { brl, dataCurta, diasAte, FORMAS_PAGAMENTO, iniciais } from "@/lib/formatar";
import { comTamanho } from "@/lib/tamanhos";
import type { Parcela, Venda } from "@/lib/tipos";
import { hojeBrasil, statusDaParcela } from "@/lib/cobranca";
import { IconeCodigo, IconeMais } from "@/components/icones";
import { receberParcela } from "./actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Início" };

export default async function PainelPage() {
  const { supabase, loja, user } = await getMinhaLoja();
  // Tudo em paralelo: cada consulta é uma ida ao banco
  const consultaVendas = supabase
    .from("vendas")
    .select("id, total, lucro, forma_pagamento, parcelas, cliente_nome, pago, criado_em, venda_itens(produto_nome, tamanho, quantidade)")
    .eq("loja_id", loja.id)
    .order("criado_em", { ascending: false })
    .limit(8);
  const consultaPendentes = supabase
    .from("parcelas")
    .select("id, venda_id, numero, total_parcelas, valor, vence_em, pago_em, vendas(cliente_nome)")
    .eq("loja_id", loja.id)
    .is("pago_em", null)
    .order("vence_em", { ascending: true });
  // Variantes das sacolas abertas, filtradas pelo status da sacola no próprio banco
  const consultaVariantes = supabase
    .from("variantes")
    .select("estoque, vendidos, produtos!inner(nome, preco, sacola_id, sacolas!inner(status))")
    .eq("loja_id", loja.id)
    .eq("produtos.sacolas.status", "aberta");

  const [sacolas, { data: variantes }, { data: vendas }, { data: pendentes }] = await Promise.all([
    getSacolasAbertas(loja.id),
    consultaVariantes,
    consultaVendas,
    consultaPendentes,
  ]);

  type ProdutoV = { nome: string; preco: number; sacola_id: string };
  type LinhaVariante = { estoque: number; vendidos: number; produtos: ProdutoV | ProdutoV[] };
  const vs = ((variantes ?? []) as LinhaVariante[]).map((v) => ({ ...v, p: (Array.isArray(v.produtos) ? v.produtos[0] : v.produtos) as ProdutoV }));

  // Números de cada sacola aberta (uma por empresa)
  const resumo = sacolas.map((sac) => {
    const doSac = vs.filter((v) => v.p?.sacola_id === sac.id);
    const pecas = doSac.reduce((a, v) => a + v.estoque + v.vendidos, 0);
    const vendidas = doSac.reduce((a, v) => a + v.vendidos, 0);
    const vendido = doSac.reduce((a, v) => a + v.vendidos * Number(v.p.preco), 0);
    const lucro = (vendido * Number(sac.percentual_lucro)) / 100;
    return { sac, pecas, vendidas, vendido, lucro, pct: pecas ? Math.round((vendidas / pecas) * 100) : 0, dias: diasAte(sac.devolver_ate) };
  });
  const totalVendido = resumo.reduce((a, r) => a + r.vendido, 0);
  const lucro = resumo.reduce((a, r) => a + r.lucro, 0);
  const listaVendas = (vendas ?? []) as Venda[];

  const ranking = new Map<string, number>();
  for (const v of vs) {
    if (v.p?.nome && v.vendidos) ranking.set(v.p.nome, (ranking.get(v.p.nome) ?? 0) + v.vendidos);
  }
  const maisVendidas = [...ranking.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const listaPendentes = (pendentes ?? []) as unknown as Parcela[];
  const totalReceber = listaPendentes.reduce((a, p) => a + Number(p.valor), 0);
  const hoje = hojeBrasil();
  const atrasadas = listaPendentes.filter((p) => statusDaParcela(p, hoje) === "atrasada").length;
  const nomeDe = (p: Parcela) => (Array.isArray(p.vendas) ? p.vendas[0] : p.vendas)?.cliente_nome ?? "Sem nome";
  const primeiroNome = String(user.user_metadata?.nome ?? "").split(" ")[0];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="titulo text-4xl">
            Oi{primeiroNome ? "," : ""} {primeiroNome || "você"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline"><Link href="/painel/produtos/bipar"><IconeMais tamanho={18} />Cadastrar produtos</Link></Button>
          <Button asChild><Link href="/painel/vender"><IconeCodigo tamanho={18} />Bipar e vender</Link></Button>
        </div>
      </header>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {resumo.map(({ sac, pecas, vendidas, pct, dias }) => (
          <Link
            key={sac.id}
            href={`/painel/sacola?sacola=${sac.id}`}
            className="relative flex flex-col gap-4 overflow-hidden rounded-md bg-primary p-6 text-white"
          >
            <div className="relative flex flex-col gap-1">
              <span className="text-xs font-bold tracking-[0.14em] uppercase opacity-85">{sac.fornecedoras?.nome ?? "Sacola atual"}</span>
              <span className="titulo text-[26px]">{sac.nome}</span>
              <span className="text-sm opacity-85">
                Devolver até {dataCurta(sac.devolver_ate)} · {dias >= 0 ? `faltam ${dias} dias` : `atrasada ${-dias} dias`}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>{vendidas} de {pecas} produtos vendidos</span>
                <span className="font-bold">{pct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-card/20">
                <div className="h-2.5 rounded-full bg-card" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </Link>
        ))}
        {sacolas.length === 0 && (
          <div className="flex flex-col gap-3 rounded-md bg-primary p-6 text-white">
            <span className="titulo text-[26px]">Nenhuma sacola aberta</span>
            <Button asChild className="self-start bg-card text-primary hover:bg-card/90"><Link href="/painel/sacola?nova=1">Abrir sacola</Link></Button>
          </div>
        )}
        <div className="cartao flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Vendido {sacolas.length > 1 ? `nas ${sacolas.length} sacolas` : "na sacola"}</span>
          <span className="text-3xl font-bold">{brl(totalVendido)}</span>
          <span className="text-[13px] text-muted-foreground">{resumo.reduce((a, r) => a + r.vendidas, 0)} produtos vendidos</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-md bg-muted p-6">
          <span className="text-sm text-muted-foreground">Seu lucro</span>
          <span className="text-3xl font-bold text-primary">{brl(lucro)}</span>
          <span className="text-[13px] text-muted-foreground">
            {brl(totalVendido - lucro)} para {sacolas.length > 1 ? "as empresas" : "a empresa"}
          </span>
        </div>
      </section>

      <section className="flex flex-wrap gap-4">
        <div className="cartao flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          <h2 className="titulo text-2xl">Últimas vendas</h2>
          {listaVendas.length === 0 ? (
            <p className="rounded-md border-[1.5px] border-dashed border-border p-6 text-center text-muted-foreground">
              Nenhuma venda nesta sacola ainda. <Link href="/painel/vender" className="font-bold text-primary">Fazer a primeira</Link>
            </p>
          ) : (
            <ul className="flex flex-col">
              {listaVendas.slice(0, 8).map((v) => (
                <li key={v.id} className="flex items-center gap-3 border-t border-border py-3 first:border-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-border text-xs font-bold text-primary">
                    {v.cliente_nome ? iniciais(v.cliente_nome) : (v.venda_itens?.length ?? 0)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">
                      {v.venda_itens?.map((i) => comTamanho(i.produto_nome, i.tamanho)).join(", ")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {dataCurta(v.criado_em)}{v.cliente_nome ? ` · ${v.cliente_nome}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-bold">{brl(v.total)}</span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {FORMAS_PAGAMENTO[v.forma_pagamento]}{v.parcelas > 1 ? ` ${v.parcelas}x` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <div className="cartao flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[17px] font-bold">Caderninho</h2>
              <span className="text-xl font-bold text-primary">{brl(totalReceber)}</span>
            </div>
            {atrasadas > 0 && (
              <p className="rounded-xl bg-[#FFF1D6] px-3 py-2 text-xs font-semibold text-[#7A4A00]">
                {atrasadas} {atrasadas === 1 ? "parcela atrasada" : "parcelas atrasadas"}
              </p>
            )}
            {listaPendentes.length === 0 && <p className="text-sm text-muted-foreground">Ninguém devendo. Que beleza!</p>}
            {listaPendentes.slice(0, 4).map((p) => {
              const st = statusDaParcela(p, hoje);
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-primary">
                    {iniciais(nomeDe(p))}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{nomeDe(p)}</span>
                    <span className={`text-xs ${st === "atrasada" ? "font-bold text-[#9A3412]" : "text-muted-foreground"}`}>
                      {p.total_parcelas > 1 ? `${p.numero}/${p.total_parcelas} · ` : ""}
                      {st === "atrasada" ? "venceu" : "vence"} {dataCurta(p.vence_em)}
                    </span>
                  </span>
                  <form action={receberParcela.bind(null, p.id)} className="flex items-center gap-2">
                    <span className="text-sm font-bold">{brl(p.valor)}</span>
                    <button className="h-9 rounded-full bg-muted px-3 text-xs font-bold text-primary">Recebi</button>
                  </form>
                </div>
              );
            })}
            <Button asChild variant="outline" className="h-11 text-sm"><Link href="/painel/caderninho">Abrir o caderninho</Link></Button>
          </div>
          <div className="flex flex-col gap-3 rounded-md bg-muted p-6">
            <h2 className="text-[17px] font-bold">Mais vendidos</h2>
            {maisVendidas.length === 0 && <p className="text-sm text-muted-foreground">Aparece aqui depois das primeiras vendas.</p>}
            {maisVendidas.map(([nome, qtd]) => (
              <div key={nome} className="flex justify-between gap-3 text-sm">
                <span className="truncate">{nome}</span>
                <strong>{qtd}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
