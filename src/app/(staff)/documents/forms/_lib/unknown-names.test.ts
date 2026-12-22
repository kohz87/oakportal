import { describe, expect, it } from "vitest";
import { unknownNames } from "./unknown-names";

describe("unknownNames", () => {
  it("returns nothing when every name is known", () => {
    expect(unknownNames("[form_title] [name]", ["form_title", "name"])).toEqual([]);
  });

  it("returns each unknown name once, in the order it first appears", () => {
    expect(unknownNames("[a] [b] [a] text", ["b"])).toEqual(["a"]);
    expect(unknownNames("[z] [y] [z]", [])).toEqual(["z", "y"]);
  });

  it("returns nothing for text with no square brackets", () => {
    expect(unknownNames("Passport copy", [])).toEqual([]);
  });
});
