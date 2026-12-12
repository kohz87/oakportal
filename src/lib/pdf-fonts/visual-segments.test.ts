import { describe, expect, it } from "vitest";
import { visualSegments } from "./visual-segments";

describe("visualSegments", () => {
  it("keeps Latin text as one left to right span", () => {
    expect(visualSegments("Hello world")).toEqual([{ text: "Hello world", level: 0 }]);
  });

  it("puts an Arabic phrase in one right to left span", () => {
    expect(visualSegments("محمد علي")).toEqual([{ text: "محمد علي", level: 1 }]);
  });

  it("keeps Latin, Arabic and digits in visual order", () => {
    expect(visualSegments("Ali محمد 12")).toEqual([
      { text: "Ali ", level: 0 },
      { text: "12", level: 2 },
      { text: "محمد ", level: 1 },
    ]);
  });

  it("mirrors brackets around Arabic-Indic digits", () => {
    expect(visualSegments("محمد (١٢)")).toEqual([
      { text: ")", level: 1 },
      { text: "١٢", level: 2 },
      { text: "محمد (", level: 1 },
    ]);
  });

  it("resolves an isolate on its own and drops the isolate marks", () => {
    expect(visualSegments("⁨محمد⁩ (2 pages)", "ltr")).toEqual([
      { text: "محمد", level: 1 },
      { text: " (2 pages)", level: 0 },
    ]);
  });

  it("returns nothing for empty text", () => {
    expect(visualSegments("")).toEqual([]);
  });

  // Property: whatever the input, the output holds every kept character once, and nothing else.
  it("keeps every non-control character exactly once over mixed input", () => {
    const pool = [
      "a", "Z", " ", "1", "٣", "(", ")", "[", "]", "+", "-", "$", ",", ".", "،", "́",
      "م", "ح", "ا", "א", "क", "्", "ー", "😀", "‎", "‏", "‪", "‫", "‬",
      "⁦", "⁧", "⁨", "⁩", "‍", "\t",
    ];
    const removed = new Set([0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0x200e, 0x200f]);
    let seed = 20261212;
    const next = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed;
    };
    for (let round = 0; round < 300; round++) {
      let text = "";
      const length = next() % 12;
      for (let i = 0; i < length; i++) text += pool[next() % pool.length];
      for (const base of ["auto", "ltr"] as const) {
        const out = visualSegments(text, base)
          .map((s) => s.text)
          .join("");
        const want = Array.from(text)
          .filter((ch) => !removed.has(ch.codePointAt(0) ?? 0))
          .sort();
        expect(Array.from(out).sort()).toEqual(want);
      }
    }
  });

  it("handles a very long value", () => {
    expect(visualSegments("a".repeat(300_000))).toHaveLength(1);
  });
});
