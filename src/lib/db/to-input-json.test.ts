import { describe, expect, it } from "vitest";
import { toInputJson } from "./to-input-json";
import { toInputJsonObject } from "./to-input-json-object";

describe("toInputJson", () => {
  it("copies plain data and drops undefined properties", () => {
    const source = { a: 1, b: ["x", null, { c: true }], d: undefined };
    const out = toInputJson(source);
    expect(out).toEqual({ a: 1, b: ["x", null, { c: true }] });
    expect(out).not.toBe(source);
  });

  it("turns a Date into its ISO text", () => {
    expect(toInputJson({ at: new Date("2026-01-02T03:04:05.000Z") })).toEqual({ at: "2026-01-02T03:04:05.000Z" });
  });

  it("refuses values that are not plain JSON", () => {
    expect(() => toInputJson({ n: BigInt(1) })).toThrow(TypeError);
    expect(() => toInputJson({ n: Number.NaN })).toThrow("not finite");
    expect(() => toInputJson({ f: () => 1 })).toThrow(TypeError);
    expect(() => toInputJson({ m: new Map() })).toThrow("class instance");
    expect(() => toInputJson(undefined)).toThrow(TypeError);
  });

  it("toInputJsonObject refuses an array", () => {
    expect(toInputJsonObject({ a: 1 })).toEqual({ a: 1 });
    expect(() => toInputJsonObject([1])).toThrow("array");
  });
});
