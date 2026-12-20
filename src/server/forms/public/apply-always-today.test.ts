import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "./public-form-view";
import { applyAlwaysToday } from "./apply-always-today";

const today = "2026-12-20";

function field(key: string, overrides: Partial<PublicFormField>, rules: Record<string, unknown> = {}): PublicFormField {
  return {
    id: key,
    key,
    type: "SHORT_TEXT",
    label: key,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    inputType: "date",
    validation: readFieldValidation({ alwaysDefaultToday: true, ...rules }),
    ...overrides,
  };
}

describe("applyAlwaysToday", () => {
  it("sets today over a typed other date", () => {
    const fields = [field("visit", {})];
    expect(applyAlwaysToday(fields, { visit: "2027-01-01" }, today)).toEqual({ visit: today });
  });

  it("sets today when the answer is absent", () => {
    expect(applyAlwaysToday([field("visit", {})], {}, today)).toEqual({ visit: today });
  });

  it("ignores other fields and other types", () => {
    const fields = [field("text", { inputType: "text" }), field("choice", { type: "DROPDOWN" })];
    expect(applyAlwaysToday(fields, { text: "a", choice: "b" }, today)).toEqual({ text: "a", choice: "b" });
  });

  it("also sets today on a read-only date question, as the old product did", () => {
    expect(applyAlwaysToday([field("visit", { isReadOnly: true })], { visit: "2027-01-01" }, today)).toEqual({ visit: today });
  });

  it("does nothing for defaults-to-today alone", () => {
    const fields = [field("visit", {}, { alwaysDefaultToday: false, defaultToday: true })];
    expect(applyAlwaysToday(fields, { visit: "2027-01-01" }, today)).toEqual({ visit: "2027-01-01" });
  });

  it("returns a new object and does not change the answers passed in", () => {
    const answers = { visit: "2027-01-01" };
    const next = applyAlwaysToday([field("visit", {})], answers, today);
    expect(next).not.toBe(answers);
    expect(answers.visit).toBe("2027-01-01");
  });

  it("gives every entry of a repeating section today, counted from its other questions", () => {
    const marker = (key: string, inputType: string) => field(key, { type: "PAGE_BREAK", inputType, validation: readFieldValidation({}) });
    const fields = [marker("people", "repeat_start"), field("when", { isReadOnly: true }), field("name", { inputType: "text", validation: readFieldValidation({}) }), marker("people_end", "repeat_end")];
    expect(applyAlwaysToday(fields, { name: ["a", "b"] }, today)).toEqual({ name: ["a", "b"], when: [today, today] });
    expect(applyAlwaysToday(fields, { name: [], when: [] }, today)).toEqual({ name: [], when: [] });
    expect(applyAlwaysToday(fields, {}, today)).toEqual({ when: today });
  });
});
