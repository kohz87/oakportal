import { describe, expect, it } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { assertFieldTypeChange } from "./assert-field-type-change";

const change = (type: FormFieldType, to: FormFieldType, extra: Partial<{ hasAnswers: boolean; mapped: boolean; preselectedCount: number }> = {}) => ({
  type,
  inputType: null,
  hasAnswers: false,
  preselectedCount: 0,
  mapped: false,
  to,
  ...extra,
});

function errorOf(fn: () => void): ValidationError {
  try {
    fn();
  } catch (error) {
    return error as ValidationError;
  }
  throw new Error("expected a ValidationError");
}

describe("assertFieldTypeChange", () => {
  it("allows a single choice to become a dropdown", () => {
    expect(() => assertFieldTypeChange(change("SINGLE_CHOICE" as FormFieldType, "DROPDOWN" as FormFieldType))).not.toThrow();
  });

  it("refuses short text to file upload", () => {
    expect(() => assertFieldTypeChange(change("SHORT_TEXT" as FormFieldType, "FILE_UPLOAD" as FormFieldType))).toThrow(ValidationError);
  });

  it("refuses single to multiple choice when answers exist, and says so", () => {
    const error = errorOf(() =>
      assertFieldTypeChange(change("SINGLE_CHOICE" as FormFieldType, "MULTIPLE_CHOICE" as FormFieldType, { hasAnswers: true })),
    );
    expect(error.fieldErrors.type?.[0]).toMatch(/earlier answers/i);
  });

  it("refuses a mapped dropdown moving to multiple choice", () => {
    expect(() =>
      assertFieldTypeChange(change("DROPDOWN" as FormFieldType, "MULTIPLE_CHOICE" as FormFieldType, { mapped: true })),
    ).toThrow(ValidationError);
  });
});
