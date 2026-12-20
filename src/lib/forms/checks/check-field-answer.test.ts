import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { checkFieldAnswer, type CheckFieldAnswerInput } from "./check-field-answer";

const today = "2026-12-20";

function input(overrides: Partial<CheckFieldAnswerInput>): CheckFieldAnswerInput {
  return { type: "SHORT_TEXT", inputType: null, rules: undefined, label: null, answers: {}, today, ...overrides };
}

describe("checkFieldAnswer", () => {
  it("checks an email input", () => {
    expect(checkFieldAnswer(input({ inputType: "email" }), "x")).toBe("Enter a valid email address.");
    expect(checkFieldAnswer(input({ inputType: "email" }), "a@b.test")).toBeNull();
  });

  it("checks a phone input, then the text rules", () => {
    expect(checkFieldAnswer(input({ inputType: "phone" }), "12345")).toBe("Enter a phone number with 6 to 15 digits.");
    expect(checkFieldAnswer(input({ inputType: "phone", rules: readFieldValidation({ maxLength: 5 }) }), "+65 912345")).toBe(
      "Use at most 5 characters.",
    );
  });

  it("checks a number input", () => {
    expect(checkFieldAnswer(input({ inputType: "number", rules: readFieldValidation({ min: 1, max: 10 }) }), "11")).toBe(
      "Enter a number of at most 10.",
    );
  });

  it("checks a date input against its bounds", () => {
    const rules = readFieldValidation({ minDate: "today" });
    expect(checkFieldAnswer(input({ inputType: "date", rules, today }), "2026-12-19")).toBe("Choose 20 Dec 2026 or later.");
  });

  it("checks a time with a zone", () => {
    expect(checkFieldAnswer(input({ inputType: "time_timezone" }), "24:00 UTC")).toBe("Enter a time, for example 2:30 pm.");
  });

  it("checks a long text box with the text rules", () => {
    const rules = readFieldValidation({ minLength: 5 });
    expect(checkFieldAnswer(input({ type: "LONG_TEXT", rules }), "abc")).toBe("Use at least 5 characters.");
  });

  it("checks a typeless question labelled as an email", () => {
    expect(checkFieldAnswer(input({ label: "Contact email" }), "x")).toBe("Enter a valid email address.");
  });

  it("does not check a typed text question by its label", () => {
    expect(checkFieldAnswer(input({ inputType: "text", label: "Contact email" }), "x")).toBeNull();
  });

  it("passes partial through to the text rules", () => {
    const rules = readFieldValidation({ minLength: 5 });
    expect(checkFieldAnswer(input({ rules, partial: true }), "abc")).toBeNull();
  });

  it("treats undefined rules as no rules", () => {
    expect(checkFieldAnswer(input({ rules: undefined }), "anything")).toBeNull();
  });

  it("does not check list questions or other types", () => {
    const rules = readFieldValidation({ minLength: 50 });
    expect(checkFieldAnswer(input({ inputType: "shareholding_list", rules }), "x")).toBeNull();
    expect(checkFieldAnswer(input({ inputType: "position_list", rules }), "x")).toBeNull();
    expect(checkFieldAnswer(input({ type: "DROPDOWN", rules }), "x")).toBeNull();
  });
});
