import { describe, expect, it } from "vitest";
import { readPercent } from "@/lib/forms/read-json/read-percent";

describe("readPercent", () => {
  it.each([
    ["missing", undefined],
    ["a numeric string", "50"],
    ["a boolean", true],
    ["an array", []],
    ["an object", {}],
    ["null", null],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
  ])("gives the fallback for %s", (_label, raw) => {
    expect(readPercent(raw, 40)).toBe(40);
  });

  it("keeps the boundary values 0 and 100", () => {
    expect(readPercent(0, 40)).toBe(0);
    expect(readPercent(100, 40)).toBe(100);
  });

  it("clamps out of range values to 0 and 100", () => {
    expect(readPercent(-5, 40)).toBe(0);
    expect(readPercent(140, 40)).toBe(100);
  });

  it("rounds to a whole number", () => {
    expect(readPercent(12.6, 40)).toBe(13);
    expect(readPercent(12.4, 40)).toBe(12);
  });

  it.each([null, undefined, "text", []])("never throws and gives the fallback for %j", (raw) => {
    expect(readPercent(raw, 40)).toBe(40);
  });

  it("reads 42 as the number 42, which is a valid percentage", () => {
    expect(readPercent(42, 40)).toBe(42);
  });
});
