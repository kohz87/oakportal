import { describe, expect, it } from "vitest";
import { groupPublicFields } from "./group-public-fields";
import { firstWrongKey } from "./first-wrong-key";
import type { PublicFormField } from "./public-form-view";

const field = (over: Partial<Omit<PublicFormField, "validation">> & { validation?: unknown }): PublicFormField => ({
  id: "id-" + (over.key ?? "x"),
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
  ...over,
}) as PublicFormField;
const fields: PublicFormField[] = [
  field({ key: "top" }),
  field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatMinItems: 1 } }),
  field({ key: "name" }),
  field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
];

describe("firstWrongKey", () => {
  it("puts a top-level question before a section", () => {
    expect(firstWrongKey(groupPublicFields(fields), { top: "Wrong", "name#0": "Wrong" })).toBe("top");
  });

  it("puts a section's own line before its entries", () => {
    expect(firstWrongKey(groupPublicFields(fields), { dirs: "Add at least 1 entry.", "name#0": "Wrong" })).toBe("dirs");
  });

  it("walks the entries in order", () => {
    expect(firstWrongKey(groupPublicFields(fields), { "name#2": "Wrong", "name#1": "Wrong" })).toBe("name#1");
  });

  it("returns null when nothing is wrong", () => {
    expect(firstWrongKey(groupPublicFields(fields), {})).toBeNull();
  });
});
