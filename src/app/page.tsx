import { redirect } from "next/navigation";
import { LogoSacolinha } from "@/components/logo-sacolinha";
import Link from "next/link";
import { SimboloSacolinha } from "@/components/logo-sacolinha";
import { IconeCaixa, IconeCodigo, IconeMegafone, IconeSacola } from "@/components/icones";
import { Button } from "@/components/ui/button";


export default async function Home({ searchParams }: PageProps<"/">) {
  // Se o Supabase mandar o link de confirmação para a página inicial, encaminha para a confirmação
  const sp = await searchParams;
  if (sp.code || sp.token_hash || sp.error_code) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
    redirect(`/auth/confirm?${q.toString()}`);
  }

  return (
    <div className="min-h-screen bg-card">
      <p className="bg-primary px-4 py-2 text-center text-[12px] font-bold tracking-[0.08em] text-white uppercase">
        Grátis para começar · Para quem revende qualquer tipo de produto
      </p>
      <header className="sticky top-0 z-20 border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Sacolinha, início" className="shrink-0"><LogoSacolinha tamanho={24} /></Link>
          <nav className="flex gap-2">
            <Button asChild variant="outline" className="h-10 px-4 whitespace-nowrap sm:h-11 sm:px-5"><Link href="/login">Entrar</Link></Button>
            <Button asChild className="h-10 px-4 whitespace-nowrap sm:h-11 sm:px-5"><Link href="/cadastro">
              <span className="sm:hidden">Criar loja</span>
              <span className="hidden sm:inline">Criar minha loja</span>
            </Link></Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-background">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-10 px-4 py-14 sm:px-6 sm:py-20">
            <div className="flex flex-[1_1_440px] flex-col gap-6">
              <span className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">Para revendedores e revendedoras</span>
              <h1 className="titulo text-[44px] sm:text-7xl">Sua vitrine, suas vendas e sua sacola num lugar só</h1>
              <p className="max-w-lg text-lg text-muted-foreground">
                Cadastre os produtos bipando a etiqueta, mostre tudo num link com a cara da sua loja, venda pelo celular e saiba na hora quanto acertar com cada fornecedor.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="h-14 px-8 text-[15px]"><Link href="/cadastro">Criar minha loja grátis →</Link></Button>
                <Button asChild variant="outline" className="h-14 px-8 text-[15px]"><Link href="/login">Já tenho conta</Link></Button>
              </div>
            </div>
            <div className="hidden flex-[0_1_380px] sm:block" aria-hidden="true">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { n: "Camisa de time", p: "R$ 149,90", t: "P · M · G · GG" },
                  { n: "Anel solitário", p: "R$ 59,90", t: "Tamanho único" },
                  { n: "Perfume 100 ml", p: "R$ 129,90", t: "Última unidade" },
                  { n: "Tênis corrida", p: "R$ 299,90", t: "38 · 39 · 40 · 41" },
                ].map((c) => (
                  <div key={c.n} className="flex flex-col overflow-hidden rounded-md border border-border bg-card">
                    <div className="flex aspect-square items-center justify-center bg-muted">
                      <SimboloSacolinha tamanho={52} sacola="var(--deep)" faixa="var(--petal)" />
                    </div>
                    <div className="flex flex-col gap-0.5 p-3">
                      <span className="text-[13px]">{c.n}</span>
                      <span className="text-lg font-bold">{c.p}</span>
                      <span className="text-[11px] text-muted-foreground">{c.t}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Para quem é" className="border-y border-border">
          <ul className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-4 py-4 sm:flex-wrap sm:justify-center sm:px-6">
            {["Roupas", "Camisetas de time", "Calçados", "Semijoias", "Acessórios", "Cosméticos", "Perfumes", "Lingerie", "Variados"].map((t) => (
              <li key={t} className="shrink-0 rounded-md border border-border px-4 py-2 text-sm font-semibold">{t}</li>
            ))}
          </ul>
        </section>

        <section className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 px-4 py-14 sm:px-6">
          {[
            { I: IconeCodigo, t: "Cadastro bipando a etiqueta", s: "Bipe a sacola inteira de uma vez e complete nome e preço numa tabela. Produto sem tamanho? Nem pede tamanho." },
            { I: IconeSacola, t: "Vitrine com a sua marca", s: "Escolha cores, letras e formato. Sua cliente vê os produtos e te chama no WhatsApp." },
            { I: IconeCaixa, t: "Acerto sem planilha", s: "No fim do ciclo, a lista do que devolver e quanto pagar a cada fornecedor fica pronta." },
            { I: IconeMegafone, t: "Novidades no grupo", s: "Mande as novidades para o grupo das clientes com foto, preço e link." },
          ].map(({ I, t, s }, i) => (
            <div key={t} className="cartao flex flex-col gap-3">
              <span className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-md bg-primary text-white"><I /></span>
                <span className="font-esportiva text-3xl font-extrabold text-border">0{i + 1}</span>
              </span>
              <h2 className="text-lg font-bold">{t}</h2>
              <p className="text-sm text-muted-foreground">{s}</p>
            </div>
          ))}
        </section>

        <section className="bg-primary text-white">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-4 py-12 sm:px-6">
            <h2 className="titulo text-4xl sm:text-5xl">Comece hoje. É grátis.</h2>
            <Button asChild className="h-14 bg-card px-8 text-[15px] text-foreground hover:bg-muted"><Link href="/cadastro">Criar minha loja →</Link></Button>
          </div>
        </section>
      </main>
    </div>
  );
}
