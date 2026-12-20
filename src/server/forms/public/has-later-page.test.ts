import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { hasLaterPage } from "./has-later-page";
import type { PublicFormField } from "./public-form-view";

function field(key: string, type = "SHORT_TEXT", extra: Partial<PublicFormField> = {}): PublicFormField {
  return { id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra };
}

describe("hasLaterPage", () => {
  const brk = field("p2", "PAGE_BREAK");
  it("sees a later page whose question depends only on a hidden question's default", () => {
    const fields = [field("name"), field("src", "HIDDEN", { validation: readFieldValidation({ defaultValue: "x" }) }), brk, field("b", "SHORT_TEXT", { condition: { fieldKey: "src", operator: "equals", value: "x" } as never })];
    expect(hasLaterPage(fields, { name: "Ann" }, [], null)).toBe(true);
  });
  it("sees none when the later page's only question stays hidden", () => {
    const fields = [field("name"), field("src", "HIDDEN", { validation: readFieldValidation({ defaultValue: "y" }) }), brk, field("b", "SHORT_TEXT", { condition: { fieldKey: "src", operator: "equals", value: "x" } as never })];
    expect(hasLaterPage(fields, { name: "Ann" }, [], null)).toBe(false);
  });
});
