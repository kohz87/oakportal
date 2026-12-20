import { describe, expect, it } from "vitest";
import { findPublishableChoiceProblems } from "./find-publishable-choice-problems";

const choice = (key: string, label: string | null, options: unknown, condition: unknown = null) => ({ key, label, type: "SINGLE_CHOICE", options, condition });

describe("findPublishableChoiceProblems", () => {
  it("finds a question whose choices save the same answer, by its label", () => {
    const questions = [choice("pick", "Pick one", [{ label: "Yes", value: "Y" }, { label: "Yes again", value: "Y" }]), choice("other", null, ["a", "b"])];
    expect(findPublishableChoiceProblems(questions)).toEqual({ duplicates: ["Pick one"], nested: [] });
  });

  it("names an unlabelled question Untitled question", () => {
    const questions = [choice("pick", "  ", ["Y", "Y"])];
    expect(findPublishableChoiceProblems(questions).duplicates).toEqual(["Untitled question"]);
  });

  it("finds a rule that waits for a nested choice", () => {
    const parent = { label: "Parent", value: "P", childOptions: [{ label: "Child", value: "C" }] };
    const questions = [
      choice("kind", "Kind", [parent]),
      { key: "detail", label: "Detail", type: "SHORT_TEXT", options: null, condition: { fieldKey: "kind", equals: "C" } },
    ];
    expect(findPublishableChoiceProblems(questions)).toEqual({ duplicates: [], nested: ["Detail"] });
  });

  it("finds nothing for a clean form", () => {
    expect(findPublishableChoiceProblems([choice("pick", "Pick", ["Yes", "No"])])).toEqual({ duplicates: [], nested: [] });
  });
});
