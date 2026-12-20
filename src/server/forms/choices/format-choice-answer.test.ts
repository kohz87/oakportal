import { describe, expect, it } from "vitest";
import { formatChoiceAnswer } from "./format-choice-answer";

const OPTIONS = [
  { value: "alpha", label: "Alpha", childOptions: [{ value: "a1", label: "Alpha one" }] },
  { value: "beta", label: "Beta" },
];

describe("formatChoiceAnswer", () => {
  it("a plain string shows its label", () => {
    expect(formatChoiceAnswer("alpha", OPTIONS)).toBe("Alpha");
  });

  it("an object shows label and detail in brackets", () => {
    expect(formatChoiceAnswer({ value: "beta", detailText: "Made up detail" }, OPTIONS)).toBe("Beta (Made up detail)");
  });

  it("children are listed after the detail with a semicolon", () => {
    expect(
      formatChoiceAnswer({ value: "alpha", detailText: "note", children: [{ value: "a1" }] }, OPTIONS),
    ).toBe("Alpha (note; Alpha one)");
  });

  it("a list joins with semicolons", () => {
    expect(formatChoiceAnswer(["alpha", { value: "beta", detailText: "d" }], OPTIONS)).toBe("Alpha; Beta (d)");
  });

  it("an unknown value shows as stored", () => {
    expect(formatChoiceAnswer("gamma", OPTIONS)).toBe("gamma");
  });

  it("no input gives an empty string", () => {
    expect(formatChoiceAnswer(null, OPTIONS)).toBe("");
    expect(formatChoiceAnswer([], OPTIONS)).toBe("");
  });

  it("a nested child shows its own label", () => {
    expect(formatChoiceAnswer({ value: "alpha", children: [{ value: "a1" }] }, OPTIONS)).toBe("Alpha (Alpha one)");
  });
});
