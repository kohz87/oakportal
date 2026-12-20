import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertUneditableRuleKept } from "./assert-uneditable-rule-kept";

const editable = { logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "x" }, { fieldKey: "b", operator: "is_empty" }] };
const uneditable = { logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "x" }, { logic: "or", rules: [{ fieldKey: "b", operator: "is_empty" }] }] };
const newRule = { fieldKey: "hasDirectors", equals: "Yes" };

describe("assertUneditableRuleKept", () => {
  it("allows a new condition over an editable group rule", () => {
    expect(() => assertUneditableRuleKept(editable, newRule, undefined)).not.toThrow();
  });

  it("refuses a new condition over an uneditable rule without Replace", () => {
    expect(() => assertUneditableRuleKept(uneditable, newRule, undefined)).toThrow(ValidationError);
    expect(() => assertUneditableRuleKept(uneditable, newRule, false)).toThrow("Use Remove rule first, then set the new rule, so the old one is not lost silently.");
  });

  it("refuses removing an uneditable rule with a plain save", () => {
    expect(() => assertUneditableRuleKept(uneditable, null, undefined)).toThrow("Use Remove rule to remove this rule.");
  });

  it("allows any change when the field's rule is not sent", () => {
    expect(() => assertUneditableRuleKept(uneditable, undefined, undefined)).not.toThrow();
  });

  it("allows a new condition over an uneditable rule when Replace is chosen", () => {
    expect(() => assertUneditableRuleKept(uneditable, newRule, true)).not.toThrow();
  });
});
