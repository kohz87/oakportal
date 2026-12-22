import { describe, expect, it } from "vitest";
import { canNameRespondent } from "./can-name-respondent";

const field = (type: string, key = "q", label: string | null = "Question", options: unknown = null) => ({ type, key, label, options }) as never;

describe("canNameRespondent", () => {
  it.each(["SHORT_TEXT", "LONG_TEXT", "SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN", "COMPANY_NAME_CHECK"])("lets a %s question name the respondent", (type) => {
    expect(canNameRespondent(field(type), false)).toBe(true);
  });

  it.each(["FILE_UPLOAD", "SIGNATURE", "PARAGRAPH", "HTML", "PAGE_BREAK", "HIDDEN"])("never lets a %s field name the respondent", (type) => {
    expect(canNameRespondent(field(type), false)).toBe(false);
  });

  it("never lets an ID number name the respondent, by its label or by its mapping", () => {
    expect(canNameRespondent(field("SHORT_TEXT", "nric_no", "NRIC number"), false)).toBe(false);
    expect(canNameRespondent(field("SHORT_TEXT", "who", "Who", { mapTo: "contact.idNumber" }), false)).toBe(false);
  });

  it("never lets a question inside a repeating section name the respondent", () => {
    expect(canNameRespondent(field("SHORT_TEXT", "director_name", "Director name"), true)).toBe(false);
  });
});
