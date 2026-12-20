import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "./public-form-view";
import { readPostedAnswer } from "./read-posted-answer";
import { answerClipLimit } from "./answer-clip-limit";

describe("readPostedAnswer", () => {
  // A made-up question with the given type, input type and rules.
  const field = (overrides: Partial<PublicFormField>): PublicFormField => ({
    id: "f1",
    key: "contact",
    type: "SHORT_TEXT",
    label: "Contact",
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    inputType: null,
    validation: readFieldValidation({}),
    ...overrides,
  });

  const post = (values: Record<string, string>): FormData => {
    const form = new FormData();
    for (const [name, value] of Object.entries(values)) form.set(name, value);
    return form;
  };

  it("reads plain text trimmed", () => {
    expect(readPostedAnswer(post({ "answer:contact": "  Ana Lim  " }), field({}))).toBe("Ana Lim");
  });

  it("joins a split phone from its code and number", () => {
    const phone = field({ inputType: "phone", validation: readFieldValidation({ splitPhoneCountryCode: true }) });
    expect(readPostedAnswer(post({ "answer:contact": "91234567", "answer:contact:code": "+65" }), phone)).toBe("+65 91234567");
  });

  it("gives blank for a split phone with only a code", () => {
    const phone = field({ inputType: "phone", validation: readFieldValidation({ splitPhoneCountryCode: true }) });
    expect(readPostedAnswer(post({ "answer:contact": "", "answer:contact:code": "+65" }), phone)).toBe("");
  });

  it("ignores the code of a phone that is not split", () => {
    const phone = field({ inputType: "phone" });
    expect(readPostedAnswer(post({ "answer:contact": "+65 91234567", "answer:contact:code": "+44" }), phone)).toBe("+65 91234567");
  });

  it("joins a time with its zone", () => {
    const time = field({ inputType: "time_timezone" });
    expect(readPostedAnswer(post({ "answer:contact": "2:30 pm", "answer:contact:zone": "Asia/Tokyo" }), time)).toBe("14:30 Asia/Tokyo");
  });

  it("gives blank for a blank time", () => {
    const time = field({ inputType: "time_timezone" });
    expect(readPostedAnswer(post({ "answer:contact": "", "answer:contact:zone": "Asia/Tokyo" }), time)).toBe("");
  });

  it("keeps text that is not a time, with its zone", () => {
    const time = field({ inputType: "time_timezone" });
    expect(readPostedAnswer(post({ "answer:contact": "late", "answer:contact:zone": "Asia/Tokyo" }), time)).toBe("late Asia/Tokyo");
  });

  it("clips a value over the answer length limit", () => {
    const limit = answerClipLimit(field({}));
    const long = "x".repeat(limit + 10);
    expect(readPostedAnswer(post({ "answer:contact": long }), field({}))).toBe("x".repeat(limit));
  });

  it("reads a missing answer as blank", () => {
    expect(readPostedAnswer(new FormData(), field({}))).toBe("");
  });
});
