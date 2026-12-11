import { describe, expect, it } from "vitest";
import { unsupportedConditionsText } from "./unsupported-conditions-text";

describe("unsupportedConditionsText", () => {
  it("says nothing when there are none", () => {
    expect(unsupportedConditionsText(0)).toBeNull();
  });
  it("words one and several, without suggesting the condition be removed", () => {
    expect(unsupportedConditionsText(1)).toBe("1 question on this form has an imported condition that Oakportal cannot apply, so it shows to everyone. Publishing is blocked while the form has this condition.");
    expect(unsupportedConditionsText(2)).toBe("2 questions on this form have imported conditions that Oakportal cannot apply, so they show to everyone. Publishing is blocked while the form has these conditions.");
  });
});
