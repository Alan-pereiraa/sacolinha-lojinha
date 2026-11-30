import { afterEach, describe, expect, it, vi } from "vitest";
import { daysUntil, formatBRL, initials, normalizeWhatsapp, parseBRL, shortDate, slugify, stripAccents, whatsappLink } from "@/lib/domain/format";

describe("format", () => {
  it("formats money in reais", () => {
    expect(formatBRL(1234.5)).toBe(new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(1234.5));
    expect(formatBRL(null)).toBe(formatBRL(0));
  });

  it("parses Brazilian money input", () => {
    expect(parseBRL("1.234,56")).toBe(1234.56);
    expect(parseBRL("89,90")).toBe(89.9);
  });

  it("builds a slug without accents or symbols", () => {
    expect(slugify("Mania Store!")).toBe("mania-store");
    expect(slugify("  Ação & Cia  ")).toBe("acao-cia");
    expect(slugify("a".repeat(60))).toHaveLength(40);
  });

  it("strips accents and lowercases", () => {
    expect(stripAccents("Sutiã Ação")).toBe("sutia acao");
  });

  it("formats short dates", () => {
    expect(shortDate("2026-11-29")).toBe("29/11/26");
    expect(shortDate("2026-11-29T10:00:00Z")).toBe("29/11/26");
  });

  it("takes up to two initials", () => {
    expect(initials("juliana costa silva")).toBe("JC");
    expect(initials("Ana")).toBe("A");
    expect(initials("  ")).toBe("?");
  });

  it("adds the Brazil country code to WhatsApp numbers", () => {
    expect(normalizeWhatsapp("(42) 99999-0000")).toBe("5542999990000");
    expect(normalizeWhatsapp("5542999990000")).toBe("5542999990000");
  });

  it("builds wa.me links only when there is a number", () => {
    expect(whatsappLink("55 42 99999-0000", "Oi!")).toBe("https://wa.me/5542999990000?text=Oi!");
    expect(whatsappLink(null, "Oi")).toBeNull();
  });
});

describe("daysUntil", () => {
  afterEach(() => vi.useRealTimers());

  it("counts whole days from today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
    expect(daysUntil("2026-12-09")).toBe(10);
    expect(daysUntil("2026-11-29")).toBe(0);
    expect(daysUntil("2026-11-27")).toBe(-2);
  });
});
