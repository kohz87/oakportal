import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "./public-form-view";
import { answerClipLimit } from "./answer-clip-limit";
import { publicOption } from "../../../../tests/helpers/public-option";
import { readPostedValue } from "./read-posted-value";

const field = (over: Partial<PublicFormField>): PublicFormField =>
  ({
    id: "f1",
    key: "x",
    type: "SHORT_TEXT",
    label: null,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    inputType: null,
    validation: readFieldValidation({}),
    ...over,
  }) as PublicFormField;

describe("readPostedValue", () => {
  it("reads the text posted under the question's own name, so an entry's copy reads its own control", () => {
    const form = new FormData();
    form.set("answer:name#1", "Bo");
    form.set("answer:long", "x".repeat(25000));
    expect(readPostedValue(form, field({ key: "name#1" }))).toBe("Bo");
    expect(readPostedValue(form, field({ key: "name#0" }))).toBe("");
    expect(readPostedValue(form, field({ key: "long", type: "LONG_TEXT" }))).toHaveLength(answerClipLimit(field({ key: "long", type: "LONG_TEXT" })));
  });

  it("reads the ticked choices of an entry and adds a locked one the browser did not post", () => {
    const form = new FormData();
    form.append("answer:kinds#0", "a");
    const options = [publicOption("a", "A"), publicOption("locked", "Locked", { requiredSelected: true })];
    expect(readPostedValue(form, field({ key: "kinds#0", type: "MULTIPLE_CHOICE", options }))).toEqual(["a", "locked"]);
  });
});
