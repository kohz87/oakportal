import { describe, expect, it } from "vitest";
import { parseFieldProblems } from "./parse-field-problems";

describe("parseFieldProblems", () => {
  it("returns nothing when there is no f value", () => {
    expect(parseFieldProblems(undefined)).toEqual([]);
  });

  it("reads one value and an array of values", () => {
    expect(parseFieldProblems("abc.tick")).toEqual([{ fieldId: "abc", why: "tick" }]);
    expect(parseFieldProblems(["abc.long", "def_1-x.fit"])).toEqual([
      { fieldId: "abc", why: "long" },
      { fieldId: "def_1-x", why: "fit" },
    ]);
  });

  it("drops an unknown reason, a bad id and markup", () => {
    expect(parseFieldProblems(["abc.nope", "bad id.tick", "<script>", "<script>.tick", "abc.required"])).toEqual([
      { fieldId: "abc", why: "required" },
    ]);
  });

  it("reads a missing initials problem", () => {
    expect(parseFieldProblems("abc.initials")).toEqual([{ fieldId: "abc", why: "initials" }]);
  });

  it("keeps one entry per field id", () => {
    expect(parseFieldProblems(["abc.long", "abc.tick"])).toEqual([{ fieldId: "abc", why: "long" }]);
  });

  it("reads the places of letters that can't be printed, and nothing else after a reason", () => {
    expect(parseFieldProblems("abc.print.3-5-12")).toEqual([{ fieldId: "abc", why: "print", at: [3, 5, 12] }]);
    expect(parseFieldProblems("abc.print")).toEqual([{ fieldId: "abc", why: "print" }]);
    expect(parseFieldProblems(["abc.print.x", "abc.print.1-", "abc.print.1.2", "abc.tick.1", "abc.print.1234"])).toEqual([]);
  });
});
