import { describe, expect, it } from "vitest";
import { matchChoiceOption } from "./match-choice-option";

const OPTIONS = [{ value: " MB " }, { value: "SG" }];

describe("matchChoiceOption", () => {
  it("exact match wins", () => {
    expect(matchChoiceOption(OPTIONS, "SG")).toEqual({ value: "SG" });
  });

  it("trimmed match returns the stored option", () => {
    expect(matchChoiceOption(OPTIONS, "MB")).toEqual({ value: " MB " });
  });

  it("blank text matches nothing", () => {
    expect(matchChoiceOption([{ value: "" }], "   ")).toBeNull();
  });

  it("unknown text gives null", () => {
    expect(matchChoiceOption(OPTIONS, "ZZ")).toBeNull();
  });
});
