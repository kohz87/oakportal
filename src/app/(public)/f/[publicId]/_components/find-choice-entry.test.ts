import { describe, expect, it } from "vitest";
import { findChoiceEntry } from "./find-choice-entry";

describe("findChoiceEntry", () => {
  it("finds a plain pick and an object pick by the option's value", () => {
    expect(findChoiceEntry(["a", { value: "b", detailText: "t" }], "b")).toEqual({ value: "b", detailText: "t" });
    expect(findChoiceEntry(["a"], "a")).toBe("a");
  });

  it("matches ignoring spaces at either end, and returns undefined when the option is not in the answer", () => {
    expect(findChoiceEntry(["a"], " a ")).toBe("a");
    expect(findChoiceEntry(["a"], "z")).toBeUndefined();
  });
});
