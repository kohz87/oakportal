import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { WordFormat } from "./convert-types";
import { markPlace } from "./mark-place";
import { readWordCompat } from "./read-word-compat";

const line = (left: number, first: number, tabs: number[] = [], listed: Partial<NonNullable<WordFormat["listed"]>> = {}) =>
  ({ spacing: { left, first, tabs: tabs.map((at) => ({ at, kind: "left", leader: "none" })) }, listed: { after: "tab", align: "left", mark: null, signs: 2, ...listed } }) as unknown as Pick<WordFormat, "spacing" | "listed">;

describe("where the number of a list line stands", () => {
  it("is as far before the words as the line hangs, or goes to its next stop", () => {
    expect(markPlace({ tabStep: 720 }, line(720, -360), 10)).toEqual({ hang: 18 });
    expect(markPlace({ tabStep: 720 }, line(567, 0, [1134]), 10)).toEqual({ hang: 28.35, first: 28.35 });
    expect(markPlace({ tabStep: 720 }, line(0, 0), 10)).toEqual({ hang: 36, first: 36 });
    expect(markPlace({ tabStep: 709 }, line(0, 0), 10)).toEqual({ hang: 35.45, first: 35.45 });
  });

  it("is not told where Oakportal cannot know it: no tab, another side, or a stop as near as the number is wide", () => {
    expect(markPlace({ tabStep: 720 }, line(720, -360, [], { after: "space" }), 10)).toBeNull();
    expect(markPlace({ tabStep: 720 }, line(720, -360, [], { align: "right" }), 10)).toBeNull();
    expect(markPlace({ tabStep: 720 }, line(0, 0, [200]), 12)).toBeNull();
  });

  it("puts the words after the number, never on it", () => {
    fc.assert(fc.property(fc.nat(2000), fc.integer({ min: -1500, max: 1500 }), fc.array(fc.nat(4000), { maxLength: 3 }), fc.constantFrom(8, 10, 12), (left, first, tabs, pt) => {
      const found = markPlace({ tabStep: 720 }, line(left, first, tabs.sort((a, b) => a - b)), pt);
      if (!found) return;
      expect(found.hang).toBeGreaterThan(0);
      // The first words stand where the number starts and its room ends.
      expect((left + first) / 20 + found.hang).toBeCloseTo(left / 20 + (found.first ?? 0), 0);
    }));
  });

  // Regression: a file whose settings do not name its stops was measured with those of a file without settings.
  it("goes by stops half an inch apart, unless the file says otherwise or has no settings at all", () => {
    const settings = (inside: string) => '<w:settings xmlns:w="x">' + inside + "</w:settings>";
    expect([undefined, settings(""), settings('<w:defaultTabStop w:val="567"/>')].map((xml) => readWordCompat(xml).tabStep)).toEqual([709, 720, 567]);
  });
});
