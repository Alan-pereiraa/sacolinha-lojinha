import { describe, expect, it } from "vitest";
import { formatBRL } from "@/lib/domain/format";
import { durationLabel, estimatedBroadcastSeconds, productCaption } from "@/lib/domain/broadcast";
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

describe("estimatedBroadcastSeconds", () => {
  it("is zero with nothing to send", () => {
    expect(estimatedBroadcastSeconds(0, true)).toBe(0);
  });

  it("uses the average delay per product", () => {
    expect(estimatedBroadcastSeconds(1, false)).toBe(5);
    expect(estimatedBroadcastSeconds(15, false)).toBe(75);
  });

  it("adds the pause after the opening message, rounded up", () => {
    expect(estimatedBroadcastSeconds(1, true)).toBe(8);
  });
});

describe("durationLabel", () => {
  it("shows seconds under a minute", () => {
    expect(durationLabel(45)).toBe("45 s");
  });

  it("rounds to whole minutes from one minute on", () => {
    expect(durationLabel(60)).toBe("1 min");
    expect(durationLabel(95)).toBe("2 min");
  });
});
