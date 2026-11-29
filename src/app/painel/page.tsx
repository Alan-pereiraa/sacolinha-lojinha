import type { Metadata } from "next";
import Link from "next/link";
import { getMyStore } from "@/lib/data/stores";
import { listOpenBags } from "@/lib/data/bags";
import { listOpenBagVariantStats } from "@/lib/data/products";
import { listRecentSales } from "@/lib/data/sales";
import { listUnpaidInstallments } from "@/lib/data/installments";
import { PAYMENT_METHOD_LABELS, daysUntil, formatBRL, initials, shortDate } from "@/lib/domain/format";
import { withSize } from "@/lib/domain/sizes";
import { commissionOf } from "@/lib/domain/bags";
import { installmentStatus, todayBrazil } from "@/lib/domain/installments";
import { BarcodeIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { markInstallmentPaidAction } from "./caderninho/actions";

export const metadata: Metadata = { title: "Início" };

const RECENT_SALES_LIMIT = 8;
const UNPAID_PREVIEW_LIMIT = 4;
const TOP_SELLERS_LIMIT = 3;

export default async function DashboardPage() {
  const { store, user } = await getMyStore();
  const [bags, variantStats, sales, unpaid] = await Promise.all([
    listOpenBags(store.id),
    listOpenBagVariantStats(store.id),
    listRecentSales(store.id, RECENT_SALES_LIMIT),
    listUnpaidInstallments(store.id),
  ]);

  const bagSummaries = bags.map((bag) => {
    const variants = variantStats.filter((v) => v.bagId === bag.id);
    const itemCount = variants.reduce((sum, v) => sum + v.stock + v.soldCount, 0);
    const soldCount = variants.reduce((sum, v) => sum + v.soldCount, 0);
    const soldValue = variants.reduce((sum, v) => sum + v.soldCount * v.price, 0);
    const commission = commissionOf(soldValue, bag.commissionRate);
    return {
      bag,
      itemCount,
      soldCount,
      soldValue,
      commission,
      soldPercent: itemCount ? Math.round((soldCount / itemCount) * 100) : 0,
      daysLeft: daysUntil(bag.returnBy),
    };
  });
  const totalSold = bagSummaries.reduce((sum, s) => sum + s.soldValue, 0);
  const totalCommission = bagSummaries.reduce((sum, s) => sum + s.commission, 0);

  const salesByProduct = new Map<string, number>();
  for (const v of variantStats) {
    if (v.productName && v.soldCount) salesByProduct.set(v.productName, (salesByProduct.get(v.productName) ?? 0) + v.soldCount);
  }
  const topSellers = [...salesByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP_SELLERS_LIMIT);

  const totalReceivable = unpaid.reduce((sum, i) => sum + i.amount, 0);
  const today = todayBrazil();
  const overdueCount = unpaid.filter((i) => installmentStatus(i, today) === "overdue").length;
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="heading text-4xl">
            Oi{firstName ? "," : ""} {firstName || "você"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline"><Link href="/painel/produtos/bipar"><PlusIcon size={18} />Cadastrar produtos</Link></Button>
          <Button asChild><Link href="/painel/vender"><BarcodeIcon size={18} />Bipar e vender</Link></Button>
        </div>
      </header>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {bagSummaries.map(({ bag, itemCount, soldCount, soldPercent, daysLeft }) => (
          <Link key={bag.id} href={`/painel/sacola?sacola=${bag.id}`} className="relative flex flex-col gap-4 overflow-hidden rounded-md bg-primary p-6 text-white">
            <div className="relative flex flex-col gap-1">
              <span className="text-xs font-medium opacity-85">{bag.supplierName ?? "Sacola atual"}</span>
              <span className="heading text-[26px]">{bag.name}</span>
              <span className="text-sm opacity-85">
                Devolver até {shortDate(bag.returnBy)} · {daysLeft >= 0 ? `faltam ${daysLeft} dias` : `atrasada ${-daysLeft} dias`}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>{soldCount} de {itemCount} produtos vendidos</span>
                <span className="font-bold">{soldPercent}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-card/20">
                <div className="h-2.5 rounded-full bg-card" style={{ width: `${soldPercent}%` }} />
              </div>
            </div>
          </Link>
        ))}
        {bags.length === 0 && (
          <div className="flex flex-col gap-3 rounded-md bg-primary p-6 text-white">
            <span className="heading text-[26px]">Nenhuma sacola aberta</span>
            <Button asChild className="self-start bg-card text-primary hover:bg-card/90"><Link href="/painel/sacola?nova=1">Abrir sacola</Link></Button>
          </div>
        )}
        <div className="panel flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Vendido {bags.length > 1 ? `nas ${bags.length} sacolas` : "na sacola"}</span>
          <span className="text-3xl font-bold">{formatBRL(totalSold)}</span>
          <span className="text-[13px] text-muted-foreground">{bagSummaries.reduce((sum, s) => sum + s.soldCount, 0)} produtos vendidos</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-md bg-muted p-6">
          <span className="text-sm text-muted-foreground">Seu lucro</span>
          <span className="text-3xl font-bold text-primary">{formatBRL(totalCommission)}</span>
          <span className="text-[13px] text-muted-foreground">
            {formatBRL(totalSold - totalCommission)} para {bags.length > 1 ? "as empresas" : "a empresa"}
          </span>
        </div>
      </section>

      <section className="flex flex-wrap gap-4">
        <div className="panel flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          <h2 className="heading text-2xl">Últimas vendas</h2>
          {sales.length === 0 ? (
            <p className="rounded-md border-[1.5px] border-dashed border-border p-6 text-center text-muted-foreground">
              Nenhuma venda nesta sacola ainda. <Link href="/painel/vender" className="font-bold text-primary">Fazer a primeira</Link>
            </p>
          ) : (
            <ul className="flex flex-col">
              {sales.map((sale) => (
                <li key={sale.id} className="flex items-center gap-3 border-t border-border py-3 first:border-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-border text-xs font-bold text-primary">
                    {sale.customerName ? initials(sale.customerName) : sale.items.length}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{sale.items.map((i) => withSize(i.productName, i.size)).join(", ")}</span>
                    <span className="text-xs text-muted-foreground">
                      {shortDate(sale.createdAt)}{sale.customerName ? ` · ${sale.customerName}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-bold">{formatBRL(sale.total)}</span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {PAYMENT_METHOD_LABELS[sale.paymentMethod]}{sale.installmentCount > 1 ? ` ${sale.installmentCount}x` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <div className="panel flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[17px] font-bold">Caderninho</h2>
              <span className="text-xl font-bold text-primary">{formatBRL(totalReceivable)}</span>
            </div>
            {overdueCount > 0 && (
              <p className="rounded-xl bg-[#FFF1D6] px-3 py-2 text-xs font-semibold text-[#7A4A00]">
                {overdueCount} {overdueCount === 1 ? "parcela atrasada" : "parcelas atrasadas"}
              </p>
            )}
            {unpaid.length === 0 && <p className="text-sm text-muted-foreground">Ninguém devendo. Que beleza!</p>}
            {unpaid.slice(0, UNPAID_PREVIEW_LIMIT).map((installment) => {
              const isOverdue = installmentStatus(installment, today) === "overdue";
              const customerName = installment.sale?.customerName ?? "Sem nome";
              return (
                <div key={installment.id} className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-primary">
                    {initials(customerName)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{customerName}</span>
                    <span className={`text-xs ${isOverdue ? "font-bold text-[#9A3412]" : "text-muted-foreground"}`}>
                      {installment.installmentCount > 1 ? `${installment.number}/${installment.installmentCount} · ` : ""}
                      {isOverdue ? "venceu" : "vence"} {shortDate(installment.dueOn)}
                    </span>
                  </span>
                  <form action={markInstallmentPaidAction.bind(null, installment.id)} className="flex items-center gap-2">
                    <span className="text-sm font-bold">{formatBRL(installment.amount)}</span>
                    <button className="h-9 rounded-full bg-muted px-3 text-xs font-bold text-primary">Recebi</button>
                  </form>
                </div>
              );
            })}
            <Button asChild variant="outline" className="h-11 text-sm"><Link href="/painel/caderninho">Abrir o caderninho</Link></Button>
          </div>
          <div className="flex flex-col gap-3 rounded-md bg-muted p-6">
            <h2 className="text-[17px] font-bold">Mais vendidos</h2>
            {topSellers.length === 0 && <p className="text-sm text-muted-foreground">Aparece aqui depois das primeiras vendas.</p>}
            {topSellers.map(([name, quantity]) => (
              <div key={name} className="flex justify-between gap-3 text-sm">
                <span className="truncate">{name}</span>
                <strong>{quantity}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
