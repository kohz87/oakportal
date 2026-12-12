import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fitTextBox } from "./fit-text-box";

const measure = (t: string, s: number) => [...t].length * s * 0.5;
const CONTROL_OR_SPACE = /[\s\x00-\x1F\x7F]/g;

describe("fitTextBox", () => {
  it("keeps a short name on one line at the full size, on the old baseline", () => {
    const out = fitTextBox({ text: "Mei Ling Tan", width: 200, height: 40, measure });
    expect(out.fits).toBe(true);
    expect(out.size).toBe(12);
    expect(out.lines).toHaveLength(1);
    expect(out.lines[0]!.x).toBe(2);
    expect(out.lines[0]!.baseline).toBeCloseTo((40 - 12) / 2 + 9.6, 6);
  });

  it("wraps a 92-character spaced name in a narrow box without splitting words", () => {
    const name = "Harbourline Meridian Shipping and Logistics Holdings Company of Singapore Private Limited SG";
    expect(name).toHaveLength(92);
    const out = fitTextBox({ text: name, width: 113, height: 42, measure });
    expect(out.fits).toBe(true);
    expect(out.size).toBeGreaterThanOrEqual(6);
    expect(out.lines.length).toBeGreaterThan(1);
    for (const line of out.lines) expect(measure(line.text, out.size)).toBeLessThanOrEqual(109);
    expect(out.lines.map((l) => l.text).join(" ")).toBe(name);
  });

  it("breaks a word wider than a box that has the height for it, but only after trying it whole", () => {
    const out = fitTextBox({ text: "Balasubramaniam", width: 44, height: 40, measure });
    expect(out.fits).toBe(true);
    expect(out.size).toBe(6);
    expect(out.lines.length).toBeGreaterThan(1);
    expect(out.lines.map((l) => l.text).join("")).toBe("Balasubramaniam");
    expect(fitTextBox({ text: "Balasubramaniam", width: 52, height: 40, measure }).lines).toHaveLength(1);
  });

  it("keeps one 80-letter word whole in a box too small for it, and still prints all of it", () => {
    const word = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz".slice(0, 80);
    const out = fitTextBox({ text: word, width: 60, height: 20, measure });
    expect(out.fits).toBe(false);
    expect(out.lines.map((l) => l.text).join("")).toBe(word);
    for (const line of out.lines) expect(measure(line.text, out.size)).toBeLessThanOrEqual(56);
    const block = (out.lines.length - 1) * out.size * 1.2 + out.size;
    expect(block).toBeLessThanOrEqual(20);
  });

  it("wraps Chinese text between characters into several lines that fit", () => {
    const text = "陈伟明".repeat(10);
    const out = fitTextBox({ text, width: 100, height: 60, measure });
    expect(out.fits).toBe(true);
    expect(out.lines.length).toBeGreaterThan(1);
    expect(out.lines.map((l) => l.text).join("")).toBe(text);
  });

  it("shrinks a short text in a box 8 points high to the floor of 4.8", () => {
    const out = fitTextBox({ text: "Tan", width: 200, height: 8, measure });
    expect(out.fits).toBe(true);
    expect(out.size).toBeCloseTo(4.8, 6);
  });

  it("does not throw in a box 4 points high when the text is too long for one line", () => {
    const out = fitTextBox({ text: "a very long answer that will not fit on one line at all", width: 30, height: 4, measure });
    expect(out.fits).toBe(false);
    expect(out.lines.map((l) => l.text).join(" ")).toBe("a very long answer that will not fit on one line at all");
  });

  it("returns an empty, fitting layout for blank text", () => {
    expect(fitTextBox({ text: " \t\n ", width: 50, height: 20, measure })).toEqual({ fits: true, size: 12, lines: [] });
  });

  const bounded = (text: fc.Arbitrary<string>) =>
    fc.property(text, fc.integer({ min: 1, max: 600 }), fc.integer({ min: 1, max: 200 }), (value, width, height) => {
      const out = fitTextBox({ text: value, width, height, measure });
      if (width >= 24 && height >= 18 && [...value].length <= 500) {
        for (const line of out.lines) expect(measure(line.text, out.size)).toBeLessThanOrEqual(width - 4 + 1e-9);
        const block = out.lines.length === 0 ? 0 : (out.lines.length - 1) * out.size * 1.2 + out.size;
        expect(block).toBeLessThanOrEqual(height + 1e-9);
        const joined = out.lines.map((l) => l.text).join("").replace(CONTROL_OR_SPACE, "");
        expect(joined).toBe(value.replace(CONTROL_OR_SPACE, ""));
      }
    });

  it("never throws on any binary string, and keeps the box and the characters for normal sizes", () => {
    fc.assert(bounded(fc.string({ unit: "binary", maxLength: 500 })));
  });

  it("never throws on full Unicode, and keeps the box and the characters for normal sizes", () => {
    fc.assert(bounded(fc.string({ unit: "grapheme", maxLength: 500 })));
  });

  it("keeps the box and the characters for mixed words, spaces, long runs, CJK and combining marks", () => {
    const piece = fc.constantFrom("word", " ", "  ", "\t", "陈伟明", "e\u0301", "a".repeat(40), "\n", "Ünïcödé", "\u{1F600}");
    fc.assert(bounded(fc.array(piece, { maxLength: 120 }).map((parts) => parts.join(""))));
  });
});
