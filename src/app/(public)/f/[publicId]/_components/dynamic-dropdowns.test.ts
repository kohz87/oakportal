import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { dynamicDropdowns } from "./dynamic-dropdowns";

const field = (key: string, extra: Partial<PublicFormField>): PublicFormField => ({
  id: key, key, type: "DROPDOWN", label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra,
});

describe("dynamicDropdowns", () => {
  it("lists only the dropdowns whose choices come from a section, with only the keys that name the source", () => {
    const validation = readFieldValidation({ optionsFromRepeatFieldKey: "name", optionsFromRepeatKindKey: "kind", maxLength: 9 });
    const list = dynamicDropdowns([field("name", { type: "SHORT_TEXT" }), field("signer", { validation }), field("plain", { validation: readFieldValidation({}) }), field("t", { type: "SHORT_TEXT", validation })]);
    expect(list.map((item) => item.key)).toEqual(["signer"]);
    expect(Object.keys(list[0]!.validation as object).sort()).toEqual(["optionsFromRepeatFieldIdKey", "optionsFromRepeatFieldKey", "optionsFromRepeatKindKey", "optionsFromRepeatRoleKeys"]);
  });

  it("leaves out a dropdown whose names are asked on another page, so the browser never empties its choices", () => {
    const validation = readFieldValidation({ optionsFromRepeatFieldKey: "name" });
    expect(dynamicDropdowns([field("signer", { validation })])).toEqual([]);
  });

  it("leaves out the link to an ID number question, so the browser offers people by place", () => {
    const validation = readFieldValidation({ optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "nric" });
    const list = dynamicDropdowns([field("name", { type: "SHORT_TEXT" }), field("nric", { type: "SHORT_TEXT", isIdNumber: true }), field("who", { validation })]);
    expect(readFieldValidation(list[0]?.validation).optionsFromRepeatFieldIdKey).toBeNull();
  });
});
