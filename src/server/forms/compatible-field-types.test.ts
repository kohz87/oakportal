import { describe, expect, it } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { compatibleFieldTypes } from "./compatible-field-types";

const input = (type: FormFieldType, extra: Partial<{ inputType: string | null; hasAnswers: boolean; preselectedCount: number }> = {}) => ({
  type,
  inputType: null,
  hasAnswers: false,
  preselectedCount: 0,
  ...extra,
});

describe("compatibleFieldTypes", () => {
  it("swaps short and long text for plain text", () => {
    expect(compatibleFieldTypes(input("SHORT_TEXT" as FormFieldType))).toEqual(["SHORT_TEXT", "LONG_TEXT"]);
  });

  it("does not swap text with a special input type", () => {
    expect(compatibleFieldTypes(input("SHORT_TEXT" as FormFieldType, { inputType: "email" }))).toEqual(["SHORT_TEXT"]);
  });

  it("swaps single and dropdown choice even with answers, and adds no multiple choice", () => {
    expect(compatibleFieldTypes(input("SINGLE_CHOICE" as FormFieldType, { hasAnswers: true }))).toEqual(["SINGLE_CHOICE", "DROPDOWN"]);
  });

  it("adds multiple choice to single choice when there are no answers", () => {
    expect(compatibleFieldTypes(input("SINGLE_CHOICE" as FormFieldType))).toEqual(["SINGLE_CHOICE", "DROPDOWN", "MULTIPLE_CHOICE"]);
  });

  it("does not move multiple choice to single or dropdown with two preselected options", () => {
    expect(compatibleFieldTypes(input("MULTIPLE_CHOICE" as FormFieldType, { preselectedCount: 2 }))).toEqual(["MULTIPLE_CHOICE"]);
  });

  it("returns only the current type for types that cannot change", () => {
    for (const type of ["FILE_UPLOAD", "SIGNATURE", "HIDDEN", "PARAGRAPH", "PAGE_BREAK"] as FormFieldType[]) {
      expect(compatibleFieldTypes(input(type))).toEqual([type]);
    }
  });
});
