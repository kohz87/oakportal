import { describe, expect, it } from "vitest";
import type { PublicFormField } from "./public-form-view";
import { entryIdMessages } from "./entry-id-messages";

function field(key: string, type: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
    isIdNumber: false, condition: null, options: [], ...extra,
  };
}
const FIELDS = [
  field("START", "PAGE_BREAK", { inputType: "repeat_start" }),
  field("NAME", "SHORT_TEXT"),
  field("NRIC", "SHORT_TEXT", { isIdNumber: true }),
  field("END", "PAGE_BREAK", { inputType: "repeat_end" }),
];
const marker = (reason?: string) => ({ masked: "Not valid, asked again", cleared: true, ...(reason ? { reason } : {}) });

describe("entryIdMessages", () => {
  it("files the reason under the person's own key", () => {
    const messages = entryIdMessages(FIELDS, { NAME: ["A", "B"], NRIC: [{ masked: "S****67D", encrypted: "x" }, marker("check-letter")] });
    expect(Object.keys(messages)).toEqual(["NRIC#1"]);
    expect(messages["NRIC#1"]).toContain("check letter");
  });
  it("leaves out a marker with no reason, so the general line stays", () => {
    expect(entryIdMessages(FIELDS, { NAME: ["A"], NRIC: [marker()] })).toEqual({});
  });
  it("ignores an unknown reason", () => {
    expect(entryIdMessages(FIELDS, { NAME: ["A"], NRIC: [marker("<b>x</b>")] })).toEqual({});
  });
});
