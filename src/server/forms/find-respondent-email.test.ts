import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { findRespondentEmail } from "./find-respondent-email";

const field = (key: string, label: string, inputType: string | null): AnswerField => ({ key, label, type: "SHORT_TEXT", inputType }) as unknown as AnswerField;

describe("findRespondentEmail", () => {
  it("finds an email box whose label does not say email", () => {
    const fields = [field("name", "Your name", null), field("contact", "Where can we reach you?", "email")];
    expect(findRespondentEmail(fields, { name: "Mei Ling Tan", contact: "mei@example.test" })).toBe("mei@example.test");
  });

  it("still finds a question whose label asks for an email", () => {
    expect(findRespondentEmail([field("e", "Email address", null)], { e: "arjun@example.test" })).toBe("arjun@example.test");
  });

  it("gives null when no question is an email box", () => {
    expect(findRespondentEmail([field("name", "Your name", null)], { name: "Mei Ling Tan" })).toBeNull();
  });
});
