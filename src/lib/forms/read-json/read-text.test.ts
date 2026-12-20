import { describe, expect, it } from "vitest";
import { readText } from "@/lib/forms/read-json/read-text";

describe("readText", () => {
  it.each([
    ["missing", undefined, null],
    ["a number", 5, null],
    ["a boolean", true, null],
    ["an array", [], null],
    ["an object", {}, null],
    ["null", null, null],
    ["blank", "   ", null],
    ["empty", "", null],
  ])("gives null for %s", (_label, raw, expected) => {
    expect(readText(raw, 10)).toBe(expected);
  });

  it("trims a good value", () => {
    expect(readText("  a  ", 10)).toBe("a");
  });

  it("keeps a value of exactly maxLength", () => {
    expect(readText("abcde", 5)).toBe("abcde");
  });

  it("cuts a longer value to maxLength by default", () => {
    expect(readText("abcdef", 5)).toBe("abcde");
    expect(readText("abcdef", 5, "cut")).toBe("abcde");
  });

  it("drops a longer value when over is drop", () => {
    expect(readText("abcdef", 5, "drop")).toBeNull();
    expect(readText("abcde", 5, "drop")).toBe("abcde");
  });

  it.each([null, undefined, 42, []])("never throws and gives null for %j", (raw) => {
    expect(readText(raw, 10)).toBeNull();
  });
});
