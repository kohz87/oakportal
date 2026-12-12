// The "Answer is" box offers an earlier question's choices as value and wording; a question with none keeps its text box.
import { describe, expect, it } from "vitest";
import { ruleSourceChoices } from "@/app/(staff)/documents/forms/[id]/builder/_lib/rule-source-choices";

describe("ruleSourceChoices", () => {
  it("reads a bare list of strings, with the same value and wording", () => {
    expect(ruleSourceChoices({ type: "DROPDOWN", options: ["Yes", "No"] })).toEqual([
      { value: "Yes", label: "Yes" },
      { value: "No", label: "No" },
    ]);
  });

  it("reads object choices as value and wording", () => {
    expect(ruleSourceChoices({ type: "DROPDOWN", options: [{ label: "I do not confirm", value: "No" }] })).toEqual([{ value: "No", label: "I do not confirm" }]);
  });

  it("collapses spaces in the wording of a choice", () => {
    expect(ruleSourceChoices({ type: "DROPDOWN", options: [{ label: "I do\n  not   confirm", value: "No" }] })).toEqual([{ value: "No", label: "I do not confirm" }]);
  });

  it("returns undefined when the question has no choices", () => {
    expect(ruleSourceChoices({ type: "DROPDOWN", options: null })).toBeUndefined();
    expect(ruleSourceChoices({ type: "DROPDOWN", options: [] })).toBeUndefined();
    expect(ruleSourceChoices({ type: "DROPDOWN", options: "text" })).toBeUndefined();
  });

  it("offers nothing for a question that is not a choice question, even with a leftover list", () => {
    expect(ruleSourceChoices({ type: "SHORT_TEXT", options: ["Yes", "No"] })).toBeUndefined();
  });

  it("offers a padded value trimmed, as a client's answer arrives", () => {
    expect(ruleSourceChoices({ type: "DROPDOWN", options: [{ label: "Main board", value: " MB " }] })).toEqual([{ value: "MB", label: "Main board" }]);
  });
});
