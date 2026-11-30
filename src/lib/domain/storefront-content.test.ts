import { describe, expect, it } from "vitest";
import { DEFAULT_PERKS, DEFAULT_TEXTS, MAX_PERKS, storefrontContent, titleParts } from "@/lib/domain/storefront-content";

describe("storefrontContent", () => {
  it("uses default texts and perks when the store has none", () => {
    const content = storefrontContent({});
    expect(content.heroTitle).toBe(DEFAULT_TEXTS.heroTitle);
    expect(content.perks).toEqual(DEFAULT_PERKS);
    expect(content.sections[0]).toEqual({ id: "new_arrivals", visible: true });
    expect(content.sections).toHaveLength(5);
  });

  it("keeps the saved order, forces products first and appends missing sections", () => {
    const content = storefrontContent({ sections: [{ id: "contact", visible: false }, { id: "new_arrivals", visible: false }] });
    expect(content.sections.map((s) => s.id)).toEqual(["new_arrivals", "contact", "hero", "perks", "about"]);
    expect(content.sections[0].visible).toBe(true);
    expect(content.sections[1].visible).toBe(false);
  });

  it("keeps an empty announcement (no bar) but trims texts", () => {
    expect(storefrontContent({ announcement: "" }).announcement).toBe("");
    expect(storefrontContent({ heroTitle: "  Oi  " }).heroTitle).toBe("Oi");
  });

  it("drops perks without title and keeps at most four", () => {
    const perks = Array.from({ length: 6 }, (_, i) => ({ title: i === 0 ? "" : `P${i}`, text: "" }));
    expect(storefrontContent({ perks }).perks.map((p) => p.title)).toEqual(["P1", "P2", "P3", "P4"]);
    expect(storefrontContent({ perks }).perks).toHaveLength(MAX_PERKS);
  });
});

describe("titleParts", () => {
  it("splits highlighted words between asterisks", () => {
    expect(titleParts("Novidades *pra você*")).toEqual([
      { highlight: false, text: "Novidades " },
      { highlight: true, text: "pra você" },
    ]);
  });
});
