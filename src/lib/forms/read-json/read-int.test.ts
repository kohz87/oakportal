import { describe, expect, it } from "vitest";
import { readInt } from "@/lib/forms/read-json/read-int";

const CLAMP = { min: 1, max: 50, over: "clamp" } as const;
const DROP = { min: 1, max: 50, over: "drop" } as const;

describe("readInt", () => {
  it.each([
    ["missing", undefined],
    ["a numeric string without strings allowed", "14"],
    ["a boolean", true],
    ["an array", []],
    ["an object", {}],
    ["null", null],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
  ])("gives null for %s", (_label, raw) => {
    expect(readInt(raw, CLAMP)).toBeNull();
  });

  it("clamps out of range values when over is clamp", () => {
    expect(readInt(0, CLAMP)).toBe(1);
    expect(readInt(51, CLAMP)).toBe(50);
  });

  it("drops out of range values when over is drop", () => {
    expect(readInt(0, DROP)).toBeNull();
    expect(readInt(51, DROP)).toBeNull();
  });

  it("keeps the boundary values of the range", () => {
    expect(readInt(1, DROP)).toBe(1);
    expect(readInt(50, DROP)).toBe(50);
    expect(readInt(50, CLAMP)).toBe(50);
  });

  it("truncates toward zero", () => {
    expect(readInt(2.9, CLAMP)).toBe(2);
    expect(readInt(-0.9, { min: -10, max: 10, over: "clamp" })).toBe(0);
  });

  it("gives plus zero, not minus zero, for a value that truncates to zero", () => {
    expect(Object.is(readInt(-0.9, { min: -10, max: 10, over: "clamp" }), 0)).toBe(true);
  });

  it("parses a numeric string after trimming when strings is allowed", () => {
    expect(readInt(" 14 ", { ...CLAMP, strings: true })).toBe(14);
    expect(readInt("12.6", { ...CLAMP, strings: true })).toBe(12);
  });

  it.each(["1e3", "x", "", "  ", "0x1F", "1,000"])("does not parse %j as a string", (raw) => {
    expect(readInt(raw, { ...CLAMP, strings: true })).toBeNull();
  });

  it.each([null, undefined, "text", []])("never throws and gives null for %j when it is not a number", (raw) => {
    expect(readInt(raw, CLAMP)).toBeNull();
  });
});
