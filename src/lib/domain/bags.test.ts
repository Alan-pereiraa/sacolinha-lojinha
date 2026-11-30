import { describe, expect, it } from "vitest";
import { commissionOf, defaultBagName, returnDate, settlement } from "@/lib/domain/bags";

describe("bags", () => {
  it("names the bag after the month", () => {
    expect(defaultBagName(new Date(2026, 10, 5))).toBe("Sacola de Novembro");
  });

  it("computes the return date", () => {
    expect(returnDate("2026-11-01", 30)).toBe("2026-12-01");
  });

  it("computes the commission", () => {
    expect(commissionOf(200, 30)).toBe(60);
  });

  it("builds the settlement from variant lines", () => {
    const result = settlement(
      [
        { productName: "Camisa", price: 100, size: "M", barcode: "1", stock: 1, soldCount: 2 },
        { productName: "Anel", price: 50, size: "Único", barcode: null, stock: 0, soldCount: 1 },
        { productName: "Brinco", price: 30, size: "Único", barcode: "3", stock: 2, soldCount: 0 },
      ],
      30,
    );
    expect(result.soldValue).toBe(250);
    expect(result.commission).toBe(75);
    expect(result.owedToSupplier).toBe(175);
    expect(result.soldCount).toBe(3);
    expect(result.returnCount).toBe(3);
    expect(result.toReturn.map((l) => l.productName)).toEqual(["Camisa", "Brinco"]);
    expect(result.sold.map((l) => l.productName)).toEqual(["Camisa", "Anel"]);
  });
});
