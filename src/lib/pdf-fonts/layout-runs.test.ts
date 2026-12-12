import { StandardFontEmbedder, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { NOTO_ORDER, type NotoKey } from "./font-files";
import { layoutRuns } from "./layout-runs";

// pdf-lib's StandardFonts and the embedder's FontNames are separate enums with the same values.
const helvetica = new Set(
  StandardFontEmbedder.for(StandardFonts.Helvetica as unknown as Parameters<typeof StandardFontEmbedder.for>[0]).encoding.supportedCodePoints,
);
const prepared = new Set<NotoKey>(NOTO_ORDER);

describe("layoutRuns", () => {
  it("draws brackets around Arabic digits in visual order", () => {
    expect(layoutRuns("محمد (١٢)", "auto", helvetica, prepared)).toEqual([
      { font: "helv", text: "(", rtl: true },
      { font: "arabic", text: "١٢", rtl: false },
      { font: "helv", text: ") ", rtl: true },
      { font: "arabic", text: "محمد", rtl: true },
    ]);
  });

  it("puts the Arabic words of a phrase in reverse run order", () => {
    expect(layoutRuns("محمد علي", "auto", helvetica, prepared)).toEqual([
      { font: "arabic", text: "علي", rtl: true },
      { font: "helv", text: " ", rtl: true },
      { font: "arabic", text: "محمد", rtl: true },
    ]);
  });

  it("keeps a Devanagari word in one run", () => {
    expect(layoutRuns("शर्मा", "auto", helvetica, prepared)).toEqual([{ font: "devanagari", text: "शर्मा", rtl: false }]);
  });

  it("keeps a Vietnamese name in Noto Sans, not the Devanagari font that also has some of its letters", () => {
    const runs = layoutRuns("Nguyễn Văn Ánh ₹", "auto", helvetica, prepared);
    expect(runs.filter((r) => r.font !== "helv").map((r) => r.font)).toEqual(["sans", "sans", "sans"]);
  });

  it("keeps a Latin name in one Helvetica run", () => {
    expect(layoutRuns("Ann Lee", "auto", helvetica, prepared)).toEqual([{ font: "helv", text: "Ann Lee", rtl: false }]);
  });

  it("keeps an accented letter in one Helvetica run", () => {
    expect(layoutRuns("é", "auto", helvetica, prepared)).toEqual([{ font: "helv", text: "é", rtl: false }]);
  });
});
