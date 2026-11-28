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
      <p className="bg-primary/10 px-4 py-2 text-center text-[13px] font-medium text-primary">
        Grátis para começar · Para quem revende qualquer tipo de produto
      </p>
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Sacolinha, início" className="shrink-0"><LogoSacolinha tamanho={24} /></Link>
          <nav className="flex gap-2">
            <Button asChild variant="ghost"><Link href="/login">Entrar</Link></Button>
            <Button asChild>
              <Link href="/cadastro">
                <span className="sm:hidden">Criar loja</span>
                <span className="hidden sm:inline">Criar minha loja</span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-[radial-gradient(ellipse_at_top_right,var(--soft),transparent_60%),linear-gradient(to_bottom,var(--blush),var(--card))]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-4 py-14 sm:px-6 sm:py-20">
            <div className="flex flex-[1_1_440px] flex-col gap-6">
              <span className="self-start rounded-full bg-primary/10 px-3 py-1 text-[13px] font-medium text-primary">Para revendedores e revendedoras</span>
              <h1 className="titulo text-[40px] sm:text-6xl">
                Sua vitrine, suas vendas e sua sacola <span className="text-primary">num lugar só</span>
              </h1>
              <p className="max-w-lg text-lg text-muted-foreground">
                Cadastre os produtos bipando a etiqueta, mostre tudo num link com a cara da sua loja, venda pelo celular e saiba na hora quanto acertar com cada fornecedor.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg"><Link href="/cadastro">Criar minha loja grátis</Link></Button>
                <Button asChild size="lg" variant="outline" className="border-border"><Link href="/login">Já tenho conta</Link></Button>
              </div>
            </div>
            <div className="hidden flex-[0_1_380px] sm:block" aria-hidden="true">
              <div className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-3 shadow-[0_20px_50px_-20px_rgba(76,29,149,0.35)] ring-1 ring-foreground/5">
                {[
                  { n: "Camisa de time", p: "R$ 149,90", t: "P · M · G · GG" },
                  { n: "Anel solitário", p: "R$ 59,90", t: "Tamanho único" },
                  { n: "Perfume 100 ml", p: "R$ 129,90", t: "Última unidade" },
                  { n: "Tênis corrida", p: "R$ 299,90", t: "38 · 39 · 40 · 41" },
                ].map((c) => (
                  <div key={c.n} className="flex flex-col overflow-hidden rounded-2xl bg-background">
                    <div className="flex aspect-square items-center justify-center bg-muted">
                      <SimboloSacolinha tamanho={48} sacola="var(--deep)" faixa="var(--petal)" />
                    </div>
                    <div className="flex flex-col gap-0.5 p-3">
                      <span className="text-[13px]">{c.n}</span>
                      <span className="text-lg font-semibold">{c.p}</span>
                      <span className="text-[11px] text-muted-foreground">{c.t}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Para quem é" className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <ul className="flex gap-2 overflow-x-auto py-2 sm:flex-wrap sm:justify-center">
            {["Roupas", "Camisetas de time", "Calçados", "Semijoias", "Acessórios", "Cosméticos", "Perfumes", "Lingerie", "Variados"].map((t) => (
              <li key={t} className="shrink-0 rounded-full bg-muted px-4 py-2 text-sm font-medium">{t}</li>
            ))}
          </ul>
        </section>

        <section className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 px-4 py-14 sm:px-6">
          {[
            { I: IconeCodigo, t: "Cadastro bipando a etiqueta", s: "Bipe a sacola inteira de uma vez e complete nome e preço numa lista. Produto sem tamanho? Nem pede tamanho." },
            { I: IconeSacola, t: "Vitrine com a sua marca", s: "Escolha cores, letras e formato. Seu cliente vê os produtos e te chama no WhatsApp." },
            { I: IconeCaixa, t: "Acerto sem planilha", s: "No fim do ciclo, a lista do que devolver e quanto pagar a cada fornecedor fica pronta." },
            { I: IconeMegafone, t: "Novidades no grupo", s: "Mande as novidades para o grupo de clientes com foto, preço e link." },
          ].map(({ I, t, s }) => (
            <div key={t} className="cartao flex flex-col gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><I /></span>
              <h2 className="text-lg font-semibold">{t}</h2>
              <p className="text-sm text-muted-foreground">{s}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-gradient-to-br from-primary to-[#5B21B6] px-8 py-10 text-primary-foreground sm:px-12">
            <div className="flex flex-col gap-2">
              <h2 className="titulo text-3xl sm:text-4xl">Comece hoje. É grátis.</h2>
              <p className="text-primary-foreground/80">Sua loja no ar em 3 passos.</p>
            </div>
            <Button asChild size="lg" className="bg-card text-primary hover:bg-card/90"><Link href="/cadastro">Criar minha loja</Link></Button>
          </div>
        </section>
      </main>
    </div>
  );
}
