import { describe, expect, it } from "vitest";
import { THEMES, contrastWithWhite, fontClassOf, paletteFromColor, photoShapeOf, storePalette, storeStyle } from "@/lib/domain/themes";

describe("themes", () => {
  it.each(["#FFFF00", "#FDE68A", "#7C3AED", "#000000"])("keeps white text readable on %s", (color) => {
    expect(contrastWithWhite(paletteFromColor(color).deep)).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the custom color only when it is a valid hex", () => {
    expect(storePalette("blue", "#123456")).toEqual(paletteFromColor("#123456"));
    expect(storePalette("blue", "red")).toEqual(THEMES.blue.colors);
    expect(storePalette("unknown", null)).toEqual(THEMES.purple.colors);
  });

  it("falls back to defaults for unknown font and shape", () => {
    expect(fontClassOf("nope")).toBe(fontClassOf("modern"));
    expect(photoShapeOf("nope")).toEqual(photoShapeOf("soft"));
  });

  it("uppercases buttons only for the sporty font", () => {
    expect(storeStyle({ font: "sporty" })).toMatchObject({ "--button-case": "uppercase" });
    expect(storeStyle({ font: "elegant" })).toMatchObject({ "--button-case": "none" });
  });
});
