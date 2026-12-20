import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { fieldDefaultAnswer } from "./field-default-answer";

const today = "2026-12-20";
const text = (rules: Record<string, unknown>, inputType: string | null = null) => ({
  type: "SHORT_TEXT",
  inputType,
  rules: readFieldValidation(rules),
  choices: [] as string[],
});

describe("fieldDefaultAnswer", () => {
  it("uses a text default", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "Singapore" }), today)).toBe("Singapore");
  });

  it("gives no text default when blank", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "  " }), today)).toBeNull();
  });

  it("gives today for a date default flag", () => {
    expect(fieldDefaultAnswer(text({ defaultToday: true }, "date"), today)).toBe(today);
  });

  it("uses a real day for a date default", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "2027-03-01" }, "date"), today)).toBe("2027-03-01");
  });

  it("gives no date default for an invalid day", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "2026-02-30" }, "date"), today)).toBeNull();
  });

  it("gives today over a default value when always today is set", () => {
    expect(fieldDefaultAnswer(text({ alwaysDefaultToday: true, defaultValue: "2027-03-01" }, "date"), today)).toBe(today);
  });

  it("keeps a number default as typed", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "1,250" }, "number"), today)).toBe("1,250");
    expect(fieldDefaultAnswer(text({ defaultValue: "lots" }, "number"), today)).toBeNull();
  });

  it("uses a dropdown default only when it is one of the choices", () => {
    const field = { type: "DROPDOWN", inputType: null, rules: readFieldValidation({ defaultValue: "Yes" }), choices: ["Yes", "No"] };
    expect(fieldDefaultAnswer(field, today)).toBe("Yes");
    expect(fieldDefaultAnswer({ ...field, choices: ["No"] }, today)).toBeNull();
  });

  it("gives no default for a choice question", () => {
    const field = { type: "SINGLE_CHOICE", inputType: null, rules: readFieldValidation({ defaultValue: "Yes" }), choices: ["Yes"] };
    expect(fieldDefaultAnswer(field, today)).toBeNull();
  });

  it("gives no default for a text default over the length cap", () => {
    expect(fieldDefaultAnswer(text({ defaultValue: "a".repeat(5001) }), today)).toBeNull();
  });
});
