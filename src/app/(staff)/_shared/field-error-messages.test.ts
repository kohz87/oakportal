import { describe, expect, it } from "vitest";
import { actionFailureText } from "./action-failure-text";
import { failureMessages } from "./field-error-messages";

const failure = (error: string, fieldErrors: Record<string, string[]>) => ({ ok: false as const, error, fieldErrors });

describe("failure messages", () => {
  it("drops the generic summary when a field says more", () => {
    expect(failureMessages(failure("Some fields are invalid", { name: ["Enter a name."] }))).toEqual(["Enter a name."]);
  });
  it("shows a repeated message once", () => {
    expect(failureMessages(failure("Enter a name.", { name: ["Enter a name."] }))).toEqual(["Enter a name."]);
  });
  it("keeps a specific summary", () => {
    expect(failureMessages(failure("Could not save.", { name: ["Enter a name."] }))).toEqual(["Could not save.", "Enter a name."]);
  });
  it("gives the toast the field message instead of the generic line", () => {
    expect(actionFailureText(failure("Some fields are invalid", { name: ["Enter a name."] }))).toBe("Enter a name.");
    expect(actionFailureText(failure("Company not found.", {}))).toBe("Company not found.");
    expect(actionFailureText(null)).toBeNull();
  });
});
