import { publicOption } from "../../../../../../tests/helpers/public-option";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { formatReviewValue } from "./format-review-value";

function field(type: string, options: PublicFormField["options"] = []): PublicFormField {
  return { id: "f", key: "q", type, label: "Q", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options };
}

describe("formatReviewValue", () => {
  it("shows a single choice by its label", () => {
    const f = field("SINGLE_CHOICE", [publicOption("yes", "Yes, please")]);
    expect(formatReviewValue(f, "yes", [])).toBe("Yes, please");
  });
  it("joins a multiple choice", () => {
    const f = field("MULTIPLE_CHOICE", [publicOption("a", "Alpha"), publicOption("b", "Beta")]);
    const text = formatReviewValue(f, ["a", "b"], []);
    expect(text).toContain("Alpha");
    expect(text).toContain("Beta");
  });
  it("shows file names for a file question", () => {
    expect(formatReviewValue(field("FILE_UPLOAD"), ["kept"], ["report.pdf", "photo.png"])).toBe("report.pdf, photo.png");
  });
  it("shows only the stored mask of an ID number", () => {
    expect(formatReviewValue(field("SHORT_TEXT"), { masked: "S****123A", encrypted: "secret" }, [])).toBe("S****123A");
  });
  it("is empty for no answer", () => {
    expect(formatReviewValue(field("SHORT_TEXT"), undefined, [])).toBe("");
    expect(formatReviewValue(field("SHORT_TEXT"), "", [])).toBe("");
    expect(formatReviewValue(field("MULTIPLE_CHOICE"), [], [])).toBe("");
  });
});

describe("formatReviewValue for a dropdown fed from a repeating section", () => {
  it("shows the person's name, not the stored id", () => {
    const field = { type: "DROPDOWN", options: [], validation: { optionsFromRepeatFieldKey: "person_name" } } as unknown as PublicFormField;
    expect(formatReviewValue(field, "new-person:1", [], { person_name: ["Ann", "Bo"] })).toBe("Bo");
  });
});
