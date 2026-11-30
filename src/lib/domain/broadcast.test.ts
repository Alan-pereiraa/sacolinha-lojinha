import { describe, expect, it } from "vitest";
import { formatBRL } from "@/lib/domain/format";
import { productCaption } from "@/lib/domain/broadcast";
import { thumbnailUrl } from "@/lib/domain/photos";

const variant = (size: string, stock: number) => ({ id: size, productId: "p", size, barcode: null, stock, soldCount: 0 });

describe("productCaption", () => {
  it("lists only sizes in stock, in order", () => {
    const caption = productCaption({ name: "Camisa", price: 99.9, variants: [variant("GG", 1), variant("P", 2), variant("M", 0)] }, "Mania", "https://x/p/1");
    expect(caption).toBe(
      ["✨ *Novidade na Mania*", "", "*Camisa*", "Tamanhos: P · GG", `💰 ${formatBRL(99.9)}`, "", "Quer a sua? Me chama no privado ou veja aqui: https://x/p/1"].join("\n"),
    );
  });

  it("omits the sizes line for one-size products", () => {
    expect(productCaption({ name: "Anel", price: 10, variants: [variant("Único", 1)] }, "Mania", "l")).not.toContain("Tamanhos");
  });
});

describe("thumbnailUrl", () => {
  it("points large photos to their thumbnail", () => {
    expect(thumbnailUrl("https://x/a__g.webp")).toBe("https://x/a__p.webp");
    expect(thumbnailUrl("https://x/old.jpg")).toBe("https://x/old.jpg");
    expect(thumbnailUrl(null)).toBeNull();
  });
});
