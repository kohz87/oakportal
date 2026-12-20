import { describe, expect, it } from "vitest";
import { readPaddingPx } from "@/lib/forms/validation/read-padding-px";

describe("readPaddingPx", () => {
  it.each([
    ["missing", undefined],
    ["a boolean", true],
    ["an array", []],
    ["an object", {}],
    ["null", null],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["a word", "wide"],
    ["-1", -1],
    ["81", 81],
    ["a string of -1", "-1"],
    ["a string of 81", "81"],
  ])("gives null for %s", (_label, raw) => {
    expect(readPaddingPx(raw)).toBeNull();
  });

  it("keeps the boundary values 0 and 80", () => {
    expect(readPaddingPx(0)).toBe(0);
    expect(readPaddingPx(80)).toBe(80);
  });

  it("rounds a number to a whole number", () => {
    expect(readPaddingPx(12.6)).toBe(13);
    expect(readPaddingPx(12.4)).toBe(12);
  });

  it("parses an integer string", () => {
    expect(readPaddingPx("12")).toBe(12);
  });

  it("gives plus zero, not minus zero, for a value that rounds to zero", () => {
    expect(Object.is(readPaddingPx(-0.4), 0)).toBe(true);
  });

  it("parses the leading whole number of a string, as Oakcloud does", () => {
    expect(readPaddingPx("12px")).toBe(12);
  });

  it.each([null, undefined, "text", []])("never throws and gives null for %j", (raw) => {
    expect(readPaddingPx(raw)).toBeNull();
  });
});
