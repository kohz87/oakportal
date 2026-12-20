import { publicOption } from "../../../../tests/helpers/public-option";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "./public-form-view";
import { initialAnswers } from "./initial-answers";

const today = "2026-12-20";

function field(overrides: Partial<PublicFormField>): PublicFormField {
  return {
    id: "f",
    key: "f",
    type: "SHORT_TEXT",
    label: "Field",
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
  };
}

const city = field({ key: "city", validation: readFieldValidation({ defaultValue: "Singapore" }) });
const visit = field({ key: "visit", inputType: "date", validation: readFieldValidation({ defaultToday: true }) });
const pick = field({
  key: "pick",
  type: "DROPDOWN",
  options: [
    publicOption("Yes", "Yes"),
    publicOption("No", "No", { defaultSelected: true }),
  ],
  validation: readFieldValidation({ defaultValue: "Yes" }),
});

describe("initialAnswers", () => {
  it("gives a fresh page its text defaults, date and preselected choices", () => {
    expect(initialAnswers([city, visit, pick], null, today)).toEqual({ city: "Singapore", visit: today, pick: "No" });
  });

  it("keeps a resumed draft's answer over its default", () => {
    expect(initialAnswers([city], { city: "Kuala Lumpur" }, today)).toEqual({ city: "Kuala Lumpur" });
  });

  it("does not put back a typed default a resumed draft lacks (the person cleared it); the page offers it only for a page not shown yet", () => {
    expect(initialAnswers([city], {}, today)).toEqual({});
  });

  it("still gives a resumed draft the date that is always today and the default of a read-only question", () => {
    const always = field({ key: "since", inputType: "date", validation: readFieldValidation({ alwaysDefaultToday: true }) });
    const fixed = field({ key: "country", isReadOnly: true, validation: readFieldValidation({ defaultValue: "Singapore" }) });
    expect(initialAnswers([always, fixed], {}, today)).toEqual({ since: today, country: "Singapore" });
  });

  it("gives every entry of a section the default, not only the first", () => {
    const marker = (key: string, inputType: string) => field({ key, type: "PAGE_BREAK", inputType, validation: readFieldValidation({ repeatMinItems: 2 }) });
    const section = [marker("dirs", "repeat_start"), city, marker("dirs_end", "repeat_end")];
    expect(initialAnswers(section, null, today)).toMatchObject({ city: ["Singapore", "Singapore"] });
    expect(initialAnswers(section, { city: ["A", "", "C"] }, today).city).toEqual(["A", "", "C"]);
  });

  it("omits an ID number from a draft", () => {
    const idNumber = field({ key: "nric", isIdNumber: true });
    expect(initialAnswers([idNumber], { nric: "S7654321A" }, today)).not.toHaveProperty("nric");
  });

  it("shows a read-only question its default", () => {
    const locked = field({ key: "locked", isReadOnly: true, validation: readFieldValidation({ defaultValue: "x" }) });
    expect(initialAnswers([locked], null, today)).toEqual({ locked: "x" });
  });

  it("puts today over a draft's date when always today is set", () => {
    const always = field({ key: "visit", inputType: "date", validation: readFieldValidation({ alwaysDefaultToday: true }) });
    expect(initialAnswers([always], { visit: "2027-01-01" }, today)).toEqual({ visit: today });
  });

  it("shows an entry added since the last save the default of a read-only question", () => {
    const marker = (key: string, inputType: string) => field({ key, type: "PAGE_BREAK", inputType });
    const locked = field({ key: "country", isReadOnly: true, validation: readFieldValidation({ defaultValue: "Singapore" }) });
    const section = [marker("dirs", "repeat_start"), city, locked, marker("dirs_end", "repeat_end")];
    expect(initialAnswers(section, { city: ["A", "B"], country: ["Singapore"] }, today).country).toEqual(["Singapore", "Singapore"]);
  });
});
