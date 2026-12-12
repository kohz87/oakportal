import { describe, expect, it } from "vitest";
import { unsupportedConditionsText } from "./unsupported-conditions-text";

describe("unsupportedConditionsText", () => {
  it("says nothing when there are none", () => {
    expect(unsupportedConditionsText(0)).toBeNull();
  });
  it("words one and several, without suggesting the condition be removed", () => {
    expect(unsupportedConditionsText(1)).toBe("1 question on this form has a show or hide rule that Oakportal cannot check, so it may show or hide at the wrong time. Publishing is blocked while the form has this rule.");
    expect(unsupportedConditionsText(2)).toBe("2 questions on this form have show or hide rules that Oakportal cannot check, so they may show or hide at the wrong time. Publishing is blocked while the form has these rules.");
  });
});
