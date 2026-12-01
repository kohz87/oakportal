import { describe, expect, it } from "vitest";
import { responseAnswerText } from "./response-answer-text";
import { matchChoice } from "./match-choice";

const choices = ["Annual compliance", "Firm service: tax"];

describe("matchChoice", () => {
  it("keeps a stored value that is already a choice", () => {
    expect(matchChoice("Annual compliance", choices)).toBe("Annual compliance");
  });
  it("finds the choice behind a stored code", () => {
    expect(matchChoice("annual_compliance", choices)).toBe("Annual compliance");
    expect(matchChoice("firm_service_tax", choices)).toBe("Firm service: tax");
  });
  it("returns null when nothing on the list matches", () => {
    expect(matchChoice("other", choices)).toBeNull();
    expect(matchChoice("  ", choices)).toBeNull();
  });
});

describe("responseAnswerText with the form's choices", () => {
  const form = { choices, byKey: { role: ["Managing director", "Company secretary"] } };
  it("shows the form's own wording for a stored code", () => {
    expect(responseAnswerText("annual_compliance", "SINGLE_CHOICE", form)).toBe("Annual compliance");
    expect(responseAnswerText(["annual_compliance"], "MULTIPLE_CHOICE", form)).toBe("Annual compliance");
  });
  it("uses the question with the same key inside repeating rows", () => {
    expect(responseAnswerText([{ fullName: "Mei Ling Tan", role: "managing_director" }], undefined, form)).toBe("Full name: Mei Ling Tan, Role: Managing director");
  });
  it("reads a leftover code in a row as words", () => {
    expect(responseAnswerText([{ kind: "firm_service" }])).toBe("Kind: Firm service");
  });
});
