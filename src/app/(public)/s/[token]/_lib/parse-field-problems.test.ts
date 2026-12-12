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
});
