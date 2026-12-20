import { describe, expect, it } from "vitest";
import { ruleFieldOf } from "./rule-field-of";

describe("ruleFieldOf", () => {
  it("carries the choices of a dropdown only", () => {
    const options = [{ value: "a", label: "A", extra: 1 }];
    expect(ruleFieldOf({ key: "k", type: "DROPDOWN", options })).toEqual({ key: "k", type: "DROPDOWN", inputType: undefined, condition: undefined, dropdownChoices: [{ value: "a", label: "A" }] });
    expect(ruleFieldOf({ key: "k", type: "SHORT_TEXT", options })).not.toHaveProperty("dropdownChoices");
  });
});
