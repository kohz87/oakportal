import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertNoNewBlankAnswers } from "./assert-no-new-blank-answers";

describe("assertNoNewBlankAnswers", () => {
  it("refuses a new simple rule with no answer", () => {
    expect(() => assertNoNewBlankAnswers(null, { fieldKey: "zz_a", equals: "" })).toThrow(ValidationError);
  });

  it("refuses a blank answer in a group, and a contains rule with no value", () => {
    expect(() => assertNoNewBlankAnswers(null, { logic: "and", rules: [{ fieldKey: "zz_a", operator: "equals", value: "x" }, { fieldKey: "zz_b", operator: "contains", value: "" }] })).toThrow(ValidationError);
  });

  it("lets a rule with answers through, and the checks that need none", () => {
    expect(() => assertNoNewBlankAnswers(null, { fieldKey: "zz_a", equals: "yes" })).not.toThrow();
    expect(() => assertNoNewBlankAnswers(null, { fieldKey: "zz_a", operator: "is_empty" })).not.toThrow();
  });

  it("lets an imported blank answer stay when it was already stored, but not a second one", () => {
    const stored = { fieldKey: "zz_a", operator: "equals", value: "" };
    expect(() => assertNoNewBlankAnswers(stored, stored)).not.toThrow();
    expect(() => assertNoNewBlankAnswers(stored, { logic: "and", rules: [stored, { fieldKey: "zz_b", equals: "" }] })).toThrow(ValidationError);
  });
});
