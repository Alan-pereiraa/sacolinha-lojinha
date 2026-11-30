import { describe, expect, it } from "vitest";
import { MAX_CATEGORIES, SEGMENTS, categoryLabel, mergeCategories, storeCategories, storeSegment } from "@/lib/domain/segments";

describe("segments", () => {
  it("falls back to assorted for unknown segments", () => {
    expect(storeSegment({ segment: "jewelry" })).toBe("jewelry");
    expect(storeSegment({ segment: "semijoias" })).toBe("assorted");
    expect(storeSegment({})).toBe("assorted");
  });

  it("uses the store's own categories or the segment presets", () => {
    expect(storeCategories({ segment: "shoes", categories: [" Tênis ", ""] })).toEqual(["Tênis"]);
    expect(storeCategories({ segment: "shoes", categories: null })).toEqual(SEGMENTS.shoes.categories);
  });

  it("adds new categories before 'Outros', ignoring case and duplicates", () => {
    expect(mergeCategories(["Blusas", "Outros"], ["Vestidos", "blusas", "Vestidos"])).toEqual(["Blusas", "Vestidos", "Outros"]);
    expect(mergeCategories(["Blusas"], ["Saias"])).toEqual(["Blusas", "Saias"]);
  });

  it("returns null when nothing is new", () => {
    expect(mergeCategories(["Blusas"], ["blusas", " "])).toBeNull();
  });

  it("never keeps more than the maximum", () => {
    const current = Array.from({ length: MAX_CATEGORIES }, (_, i) => `C${i}`);
    expect(mergeCategories(current, ["Nova"])).toHaveLength(MAX_CATEGORIES);
  });

  it("labels legacy category ids", () => {
    expect(categoryLabel("sutias")).toBe("Sutiãs");
    expect(categoryLabel("Camisas de time")).toBe("Camisas de time");
    expect(categoryLabel("")).toBe("Outros");
  });
});
