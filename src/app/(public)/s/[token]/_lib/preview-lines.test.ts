import { describe, expect, it } from "vitest";
import { previewLines } from "./preview-lines";

const measure = (t: string, s: number) => [...t].length * s * 0.5;

describe("previewLines", () => {
  it("places a short answer in the box as percentages of it", () => {
    expect(previewLines("Tan", 200, 40, measure)).toEqual([{ text: "Tan", over: false, style: { left: "1%", top: "35%", fontSize: "30cqh" } }]);
  });
  it("wraps a long answer and marks one that cannot fit", () => {
    expect(previewLines("Harbourline Meridian Shipping", 80, 60, measure).length).toBeGreaterThan(1);
    expect(previewLines("a".repeat(200), 60, 20, measure).every((l) => l.over)).toBe(true);
  });
  it("draws nothing for an empty answer or an unknown box", () => {
    expect(previewLines("", 200, 40, measure)).toEqual([]);
    expect(previewLines("Tan", 0, 40, measure)).toEqual([]);
  });
});
