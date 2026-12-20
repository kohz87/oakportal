// The builder and the preview list one line per question with a choice problem, in form order.
import { describe, expect, it } from "vitest";
import { formatFormOptionProblems } from "@/server/forms/format-form-option-problems";

describe("formatFormOptionProblems", () => {
  it("returns nothing for a clean form", () => {
    expect(
      formatFormOptionProblems([{ key: "k", condition: null, label: "Country", type: "DROPDOWN", options: [{ label: "Singapore", value: "SG" }] }]),
    ).toEqual([]);
  });

  it("gives one line per question, in form order", () => {
    const lines = formatFormOptionProblems([
      { key: "k", condition: null, label: "Size", type: "DROPDOWN", options: [{ label: "A", value: "X" }, { label: "B", value: "X" }] },
      { key: "k", condition: null, label: "Note", type: "SHORT_TEXT", options: null },
      { key: "k", condition: null, label: "Source", type: "SINGLE_CHOICE", options: [{ label: "Other", value: "other", requiredSelected: true }] },
    ]);
    expect(lines).toEqual([
      "Size: Two choices save the same answer, so a client's pick can show as the other one.",
      "Source: A choice is set to stay ticked, but only a multiple choice question can keep one ticked, so it is ignored.",
    ]);
  });

  it("joins several problems on one question with a space", () => {
    const lines = formatFormOptionProblems([
      {
        key: "k",
        condition: null,
        label: "Pick",
        type: "DROPDOWN",
        options: [{ label: "A", value: "X", requiredSelected: true }, { label: "B", value: "X" }],
      },
    ]);
    expect(lines).toEqual([
      "Pick: Two choices save the same answer, so a client's pick can show as the other one. A choice is set to stay ticked, but only a multiple choice question can keep one ticked, so it is ignored.",
    ]);
  });

  it("names an unlabeled question Untitled question", () => {
    const lines = formatFormOptionProblems([{ key: "k", condition: null, label: null, type: "DROPDOWN", options: [{ label: "A", value: "X" }, { label: "B", value: "X" }] }]);
    expect(lines).toHaveLength(1);
    expect(lines[0].startsWith("Untitled question: ")).toBe(true);
  });

  it("adds a line for a question whose rule waits for a nested choice", () => {
    const lines = formatFormOptionProblems([
      { key: "kind", condition: null, label: "Kind", type: "SINGLE_CHOICE", options: [{ label: "A", value: "A" }, { label: "B", value: "B", childOptions: [{ label: "Deep", value: "deep" }] }] },
      { key: "more", condition: { fieldKey: "kind", equals: "deep" }, label: "More", type: "SHORT_TEXT", options: null },
    ]);
    expect(lines).toEqual([
      "More: Its show or hide rule waits for a choice nested under another choice, which rules cannot see, so the rule never matches.",
    ]);
  });
});
