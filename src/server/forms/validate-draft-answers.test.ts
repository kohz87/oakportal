import { describe, expect, it } from "vitest";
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
