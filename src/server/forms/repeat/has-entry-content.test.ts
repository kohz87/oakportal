import { describe, expect, it } from "vitest";
import { hasEntryContent } from "./has-entry-content";

describe("hasEntryContent", () => {
  it("returns false for blank strings, empty arrays, nested blanks, null, undefined and false", () => {
    expect(hasEntryContent("")).toBe(false);
    expect(hasEntryContent("   ")).toBe(false);
    expect(hasEntryContent([])).toBe(false);
    expect(hasEntryContent(["", ""])).toBe(false);
    expect(hasEntryContent([[], [""]])).toBe(false);
    expect(hasEntryContent(null)).toBe(false);
    expect(hasEntryContent(undefined)).toBe(false);
    expect(hasEntryContent(false)).toBe(false);
  });

  it("returns true for non-blank strings, numbers, true, objects and arrays containing content", () => {
    expect(hasEntryContent("a")).toBe(true);
    expect(hasEntryContent(0)).toBe(true);
    expect(hasEntryContent(true)).toBe(true);
    expect(hasEntryContent(["", "a"])).toBe(true);
    expect(hasEntryContent({ masked: "x" })).toBe(true);
  });
});
