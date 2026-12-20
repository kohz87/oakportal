import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { publicOption } from "../../../../tests/helpers/public-option";
import type { PublicFormField } from "./public-form-view";
import { withDynamicOptions } from "./with-dynamic-options";

const field = (key: string, extra: Partial<PublicFormField> = {}): PublicFormField => ({
  id: key, key, type: "DROPDOWN", label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [publicOption("x", "X")], ...extra,
});

describe("withDynamicOptions", () => {
  it("gives a section-sourced dropdown the names typed so far, with the value the server accepts", () => {
    const signer = field("signer", { validation: readFieldValidation({ optionsFromRepeatFieldKey: "name" }) });
    const [shown] = withDynamicOptions([signer], { name: ["Ann", "", "Bo"] });
    expect(shown!.options.map(({ value, label }) => ({ value, label }))).toEqual([{ value: "new-person:0", label: "Ann" }, { value: "new-person:2", label: "Bo" }]);
  });

  it("returns an ordinary dropdown and other questions as they are", () => {
    const plain = field("plain");
    const text = field("t", { type: "SHORT_TEXT" });
    const [a, b] = withDynamicOptions([plain, text], { name: ["Ann"] });
    expect(a).toBe(plain);
    expect(b).toBe(text);
  });

  it("offers people by place, never by number, when the dropdown is linked to an ID number question", () => {
    const signer = field("signer", { validation: readFieldValidation({ optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "nric" }) });
    const nric = field("nric", { type: "SHORT_TEXT", isIdNumber: true });
    const [shown] = withDynamicOptions([signer, nric], { name: ["Ann"], nric: ["S1234567D"] });
    expect(shown!.options.map((option) => option.value)).toEqual(["new-person:0"]);
  });
});
