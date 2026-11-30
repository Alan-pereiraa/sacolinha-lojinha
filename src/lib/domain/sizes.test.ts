import { describe, expect, it } from "vitest";
import { hasSizes, isOneSize, sortBySize, withSize } from "@/lib/domain/sizes";

describe("sizes", () => {
  it.each(["Único", "", "u", "TU", "unica", "Tamanho único"])("treats %j as one size", (size) => {
    expect(isOneSize(size)).toBe(true);
  });

  it("treats real sizes as sizes", () => {
    expect(isOneSize("M")).toBe(false);
    expect(isOneSize("38")).toBe(false);
    expect(hasSizes([{ size: "Único" }])).toBe(false);
    expect(hasSizes([{ size: "Único" }, { size: "G" }])).toBe(true);
    expect(hasSizes(null)).toBe(false);
  });

  it("shows the size only when there is one", () => {
    expect(withSize("Camiseta", "G")).toBe("Camiseta (G)");
    expect(withSize("Anel", "Único")).toBe("Anel");
  });

  it("sorts letter sizes in order and numbers numerically", () => {
    expect(sortBySize([{ size: "GG" }, { size: "P" }, { size: "M" }]).map((s) => s.size)).toEqual(["P", "M", "GG"]);
    expect(sortBySize([{ size: "40" }, { size: "38" }, { size: "100" }]).map((s) => s.size)).toEqual(["38", "40", "100"]);
  });
});
