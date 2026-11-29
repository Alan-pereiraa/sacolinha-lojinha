import { addDays } from "@/lib/domain/installments";

const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const BAG_TERM_OPTIONS = ["30", "45", "60", "90"];
export const DEFAULT_BAG_TERM_DAYS = 60;
export const DEFAULT_COMMISSION_RATE = 30;

export function defaultBagName(date = new Date()) {
  return `Sacola de ${MONTH_NAMES[date.getMonth()]}`;
}

export function returnDate(receivedOn: string, termDays: number) {
  return addDays(receivedOn, termDays);
}

export function commissionOf(soldValue: number, commissionRate: number) {
  return (soldValue * commissionRate) / 100;
}

export type SettlementLine = { productName: string; price: number; size: string; barcode: string | null; stock: number; soldCount: number };

export function settlement(lines: SettlementLine[], commissionRate: number) {
  const toReturn = lines.filter((l) => l.stock > 0);
  const sold = lines.filter((l) => l.soldCount > 0);
  const soldValue = sold.reduce((sum, l) => sum + l.soldCount * l.price, 0);
  const commission = commissionOf(soldValue, commissionRate);
  return {
    toReturn,
    sold,
    returnCount: toReturn.reduce((sum, l) => sum + l.stock, 0),
    soldCount: sold.reduce((sum, l) => sum + l.soldCount, 0),
    soldValue,
    commission,
    owedToSupplier: soldValue - commission,
  };
}
