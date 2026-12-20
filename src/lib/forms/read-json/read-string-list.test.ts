import { describe, expect, it } from "vitest";
import { readStringList } from "@/lib/forms/read-json/read-string-list";

const LIMITS = { maxItems: 3, maxLength: 5 };

describe("readStringList", () => {
  it.each([
    ["missing", undefined],
    ["a string", "x"],
    ["a number", 5],
    ["a boolean", true],
    ["an object", {}],
    ["null", null],
  ])("gives an empty list for %s", (_label, raw) => {
    expect(readStringList(raw, LIMITS)).toEqual([]);
  });

  it("trims each item and keeps the order", () => {
    expect(readStringList(["  a ", "b", "c"], LIMITS)).toEqual(["a", "b", "c"]);
  });

  it("keeps the first maxItems only", () => {
    expect(readStringList(["a", "b", "c", "d"], LIMITS)).toEqual(["a", "b", "c"]);
  });

  it("drops an item longer than maxLength and keeps the rest", () => {
    expect(readStringList(["abcdef", "ok"], LIMITS)).toEqual(["ok"]);
    expect(readStringList(["abcde"], LIMITS)).toEqual(["abcde"]);
  });

  it("drops a non-string item without dropping the rest", () => {
    expect(readStringList(["a", 3, "b", null, [], {}, "c"], { maxItems: 10, maxLength: 5 })).toEqual(["a", "b", "c"]);
  });

  it("drops blank items", () => {
    expect(readStringList(["  ", "", "a"], LIMITS)).toEqual(["a"]);
  });

  it("drops repeats when dedupe is set, and the first one wins", () => {
    expect(readStringList(["B", "A", "B"], { ...LIMITS, dedupe: true })).toEqual(["B", "A"]);
    expect(readStringList(["B", "A", "B"], LIMITS)).toEqual(["B", "A", "B"]);
  });

  it("lower-cases before dedupe when lower is set", () => {
    expect(readStringList(["A", "a", " a "], { ...LIMITS, dedupe: true, lower: true })).toEqual(["a"]);
    expect(readStringList(["A", "B"], { ...LIMITS, lower: true })).toEqual(["a", "b"]);
  });

  it.each([null, undefined, "text", 42, {}])("never throws and gives an empty list for %j", (raw) => {
    expect(readStringList(raw, LIMITS)).toEqual([]);
  });
});
