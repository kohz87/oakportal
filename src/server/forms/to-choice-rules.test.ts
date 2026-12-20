import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { toChoiceRules } from "./to-choice-rules";

describe("toChoiceRules", () => {
  it("reads the minimum and the own-answer switch from the stored validation, with the options as given", () => {
    const options = readFieldOptions(["a", "b"]);
    expect(toChoiceRules(options, { minSelectedOptions: 2, allowCustomOption: true })).toEqual({ options, minSelected: 2, allowCustom: true });
  });

  it("defaults to no minimum and no own answer", () => {
    expect(toChoiceRules([], null)).toEqual({ options: [], minSelected: null, allowCustom: false });
  });
});
