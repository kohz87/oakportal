import { describe, expect, it } from "vitest";
import { readEntryValue } from "./read-entry-value";

describe("readEntryValue", () => {
  it("reads parallel arrays and preserves null holes and undefined past the end", () => {
    expect(readEntryValue("SHORT_TEXT", ["Ann", null, "Bo"], 0)).toBe("Ann");
    expect(readEntryValue("SHORT_TEXT", ["Ann", null, "Bo"], 1)).toBeNull();
    expect(readEntryValue("SHORT_TEXT", ["Ann", null, "Bo"], 2)).toBe("Bo");
    expect(readEntryValue("SHORT_TEXT", ["Ann"], 3)).toBeUndefined();
  });

  it("handles legacy scalar and object values on entry 0 only", () => {
    expect(readEntryValue("SHORT_TEXT", "Ann", 0)).toBe("Ann");
    expect(readEntryValue("SHORT_TEXT", "Ann", 1)).toBeUndefined();
    expect(readEntryValue("SHORT_TEXT", [{ value: "x" }], 0)).toEqual({ value: "x" });
    expect(readEntryValue("SHORT_TEXT", { value: "x" }, 0)).toEqual({ value: "x" });
    expect(readEntryValue("SHORT_TEXT", { value: "x" }, 1)).toBeUndefined();
  });

  it("handles nested multiple-choice arrays and legacy flat arrays", () => {
    expect(readEntryValue("MULTIPLE_CHOICE", [["A", "B"], ["C"]], 0)).toEqual(["A", "B"]);
    expect(readEntryValue("MULTIPLE_CHOICE", [["A", "B"], null], 1)).toEqual([]);
    expect(readEntryValue("MULTIPLE_CHOICE", [["A"]], 5)).toEqual([]);
    expect(readEntryValue("MULTIPLE_CHOICE", ["Director", "Shareholder"], 0)).toEqual(["Director", "Shareholder"]);
    expect(readEntryValue("MULTIPLE_CHOICE", ["Director", "Shareholder"], 1)).toEqual([]);
  });

  it("preserves null as null for non-multiple-choice entry 0", () => {
    expect(readEntryValue("SHORT_TEXT", null, 0)).toBeNull();
  });
});
