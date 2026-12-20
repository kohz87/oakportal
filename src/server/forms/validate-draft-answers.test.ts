import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { validateDraftAnswers } from "./validate-draft-answers";

describe("validateDraftAnswers with rules", () => {
  it("does not complain about a wrong answer to a hidden question", () => {
    const base = { label: null, isRequired: false, choices: [] as string[], mapTo: null, isIdNumber: false, condition: null };
    const fields = [
      { ...base, key: "kind", type: "SHORT_TEXT" as const },
      { ...base, key: "market", type: "DROPDOWN" as const, choices: ["MB"], condition: { fieldKey: "kind", operator: "equals", value: "Public" } },
    ];
    expect(validateDraftAnswers(fields, { kind: "Private", market: "nowhere" })).toEqual({ kind: "Private" });
  });
});


describe("validateDraftAnswers for a repeating section", () => {
  const fields: AnswerField[] = [
    { key: "dirs", type: "PAGE_BREAK", label: null, isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, inputType: "repeat_start" },
    { key: "name", type: "SHORT_TEXT", label: "Name", isRequired: true, choices: [], mapTo: null, isIdNumber: false, condition: null },
    { key: "dirs_end", type: "PAGE_BREAK", label: null, isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, inputType: "repeat_end" },
  ];

  it("keeps a blank entry, so an entry the person just added is still there when the page opens again", () => {
    expect(validateDraftAnswers(fields, { name: ["Ann", ""] })).toEqual({ name: ["Ann", ""] });
  });

  it("never refuses an entry, even a draft with more than the most", () => {
    expect(validateDraftAnswers(fields, { name: ["A", "B", "C"] }).name).toEqual(["A", "B", "C"]);
  });
});
