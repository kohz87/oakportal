import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { toChoiceSettings } from "./to-choice-settings";

describe("toChoiceSettings", () => {
  it("chips reads as buttons", () => {
    expect(toChoiceSettings(readFieldValidation({ choiceLayout: "chips" })).layout).toBe("buttons");
  });

  it("an unknown layout reads as list", () => {
    expect(toChoiceSettings(readFieldValidation({ choiceLayout: "grid" })).layout).toBe("list");
  });

  it("a non-integer minimum is ignored", () => {
    expect(toChoiceSettings(readFieldValidation({ minSelectedOptions: 2.5 })).minSelected).toBeNull();
    expect(toChoiceSettings(readFieldValidation({ minSelectedOptions: 3 })).minSelected).toBe(3);
  });

  it("defaults", () => {
    expect(toChoiceSettings(readFieldValidation({}))).toEqual({ layout: "list", inlineRight: false, minSelected: null, allowCustom: false });
  });
});
