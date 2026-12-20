import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { AnswerField } from "@/server/forms/answer-types";
import { resolveDynamicChoices } from "./resolve-dynamic-choices";

function field(key: string, extra: Partial<AnswerField> = {}): AnswerField {
  return {
    key,
    type: "SHORT_TEXT",
    label: key,
    isRequired: false,
    choices: [],
    mapTo: null,
    isIdNumber: false,
    condition: null,
    ...extra,
  };
}

describe("resolveDynamicChoices", () => {
  it("replaces dynamic dropdown choices while keeping other fields identical without mutating input", () => {
    const plainText = field("name");
    const staticDropdown = field("country", { type: "DROPDOWN", choices: ["SG"] });
    const dynamicDropdown = field("chair", {
      type: "DROPDOWN",
      choices: ["old"],
      validation: readFieldValidation({ optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "id" }),
    });
    const input = [plainText, staticDropdown, dynamicDropdown];

    const resolved = resolveDynamicChoices(input, { name: ["Ann", "Bo"], id: ["p-1", ""] });

    expect(resolved).not.toBe(input);
    expect(resolved[0]).toBe(plainText);
    expect(resolved[1]).toBe(staticDropdown);
    expect(resolved[2]).not.toBe(dynamicDropdown);
    expect(resolved[2]?.choices).toEqual(["p-1", "new-person:1"]);
    expect(dynamicDropdown.choices).toEqual(["old"]);
  });

  it("returns the exact same array reference when no dropdown is dynamic", () => {
    const input = [field("name"), field("country", { type: "DROPDOWN", choices: ["SG"] })];
    expect(resolveDynamicChoices(input, { name: ["Ann"] })).toBe(input);
  });

  it("offers each person by place, never by number, when the dropdown is linked to an ID number question", () => {
    const dropdown = field("signer", { type: "DROPDOWN", validation: readFieldValidation({ optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "id" }) });
    const [, resolved] = resolveDynamicChoices([field("id", { isIdNumber: true }), dropdown], { name: ["Ann", "Bo"], id: ["S1234567D", "S0000001I"] });
    expect(resolved?.choices).toEqual(["new-person:0", "new-person:1"]);
  });

});
