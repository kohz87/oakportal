import { describe, expect, it } from "vitest";
import { isAnsweredValue } from "./is-answered-value";

describe("isAnsweredValue", () => {
  it("is true for text and for a list with something in it", () => {
    expect(isAnsweredValue("Ann")).toBe(true);
    expect(isAnsweredValue(["a"])).toBe(true);
    expect(isAnsweredValue(["", "Bo"])).toBe(true);
  });

  it("is false for blank text, nothing, an empty list and a list of blank entries", () => {
    expect(isAnsweredValue(" ")).toBe(false);
    expect(isAnsweredValue(undefined)).toBe(false);
    expect(isAnsweredValue([])).toBe(false);
    expect(isAnsweredValue(["", ""])).toBe(false);
  });
});
