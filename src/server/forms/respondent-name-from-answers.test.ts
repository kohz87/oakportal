import { describe, expect, it } from "vitest";
import { respondentNameFromAnswers } from "./respondent-name-from-answers";

const field = (key: string, type = "SHORT_TEXT", inputType: string | null = null, label: string | null = null) =>
  ({ key, type, inputType, label, options: null, validation: null, condition: null }) as never;
const pageBreak = (key: string) => field(key, "PAGE_BREAK");

describe("respondentNameFromAnswers", () => {
  const fields = [field("surname", "SHORT_TEXT", null, "Surname"), pageBreak("page2"), field("given", "SHORT_TEXT", null, "Given name")];

  it("gives the full name when the chosen questions sit on two pages, in form order", () => {
    const answers = { given: "Mei", surname: "Tan" };
    expect(respondentNameFromAnswers(fields, answers, ["given", "surname"])).toBe("Tan Mei");
  });

  it("skips a blank, missing or whitespace answer", () => {
    expect(respondentNameFromAnswers(fields, { surname: "   ", given: "Mei" }, ["surname", "given"])).toBe("Mei");
    expect(respondentNameFromAnswers(fields, { given: "Mei" }, ["surname", "given"])).toBe("Mei");
  });

  it("gives null when no chosen question holds an answer", () => {
    expect(respondentNameFromAnswers(fields, {}, ["surname"])).toBeNull();
    expect(respondentNameFromAnswers(fields, { surname: "Tan" }, [])).toBeNull();
  });

  it("masks an ID number before the name is cut, so a cut never leaves most of it showing", () => {
    const name = respondentNameFromAnswers(fields, { surname: "A".repeat(191) + " S1234567D" }, ["surname"])!;
    expect(name).not.toContain("1234567");
    expect(name.length).toBeLessThanOrEqual(200);
  });

  it("puts a long-text answer on one line", () => {
    expect(respondentNameFromAnswers(fields, { surname: "Tan\r\n\n  Mei" }, ["surname"])).toBe("Tan Mei");
  });

  it("never takes a name from a question that was not chosen", () => {
    expect(respondentNameFromAnswers(fields, { surname: "Tan", given: "Mei" }, ["given"])).toBe("Mei");
  });

  it("never names the respondent from an ID number question, even when it is chosen", () => {
    const withId = [field("nric", "SHORT_TEXT", null, "NRIC number"), field("name", "SHORT_TEXT", null, "Name")];
    expect(respondentNameFromAnswers(withId, { nric: "S1234567D", name: "Tan" }, ["nric", "name"])).toBe("Tan");
    expect(respondentNameFromAnswers(withId, { nric: "S1234567D" }, ["nric"])).toBeNull();
  });

  it("masks an ID number that is typed into a name question", () => {
    const name = respondentNameFromAnswers([field("name", "SHORT_TEXT", null, "Name")], { name: "Tan S1234567D" }, ["name"]);
    expect(name).not.toBeNull();
    expect(name).not.toContain("1234567");
  });

  it("never names the respondent from a question inside a repeating section", () => {
    const repeated = [
      field("rs", "PAGE_BREAK", "repeat_start"),
      field("director", "SHORT_TEXT", null, "Director name"),
      field("re", "PAGE_BREAK", "repeat_end"),
      field("company", "SHORT_TEXT", null, "Company name"),
    ];
    expect(respondentNameFromAnswers(repeated, { director: "Lim Ah Kow", company: "ZZ UX TEST PTE LTD" }, ["director", "company"])).toBe("ZZ UX TEST PTE LTD");
    expect(respondentNameFromAnswers(repeated, { director: "Lim Ah Kow" }, ["director"])).toBeNull();
  });

  it("cuts the name at 200 characters", () => {
    const long = "a".repeat(300);
    const name = respondentNameFromAnswers([field("name", "SHORT_TEXT", null, "Name")], { name: long }, ["name"]);
    expect(name).toBe("a".repeat(200));
  });

  it("cuts by whole characters, so an emoji on the 200th is never split in half", () => {
    const name = respondentNameFromAnswers([field("name", "SHORT_TEXT", null, "Name")], { name: "a".repeat(199) + "\u{1F600}b" }, ["name"]);
    expect(name).toBe("a".repeat(199) + "\u{1F600}");
  });

  it("joins the parts of a person's name with a space, in the order the form has them", () => {
    const parts = [field("given", "SHORT_TEXT", null, "Given name"), field("family", "SHORT_TEXT", null, "Family name")];
    expect(respondentNameFromAnswers(parts, { given: "ZZ UX TEST", family: "Walker" }, ["family", "given"])).toBe("ZZ UX TEST Walker");
  });

  it("sets a company-name question or a choice apart with a middle dot", () => {
    const mixed = [
      field("given", "SHORT_TEXT", null, "Given name"),
      field("family", "SHORT_TEXT", null, "Family name"),
      { ...(field("firm", "SHORT_TEXT", null, "Firm") as object), options: { mapTo: "company.name" } } as never,
      field("checked", "COMPANY_NAME_CHECK", null, "Proposed company name"),
      { ...(field("kind", "DROPDOWN", null, "Kind") as object), options: [{ value: "a", label: "Director" }] } as never,
    ];
    const answers = { given: "Mei", family: "Tan", firm: "ZZ UX TEST Co", checked: "ZZ UX TEST New", kind: "a" };
    expect(respondentNameFromAnswers(mixed, answers, ["given", "family", "firm"])).toBe("Mei Tan · ZZ UX TEST Co");
    expect(respondentNameFromAnswers(mixed, answers, ["family", "checked"])).toBe("Tan · ZZ UX TEST New");
    expect(respondentNameFromAnswers(mixed, answers, ["kind", "given", "family"])).toBe("Mei Tan · Director");
  });
});
