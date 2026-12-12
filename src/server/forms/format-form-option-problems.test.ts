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
      { key: "k", condition: null, label: "Source", type: "SINGLE_CHOICE", options: [{ label: "Other", value: "other", allowTextInput: true }] },
    ]);
    expect(lines).toEqual([
      "Size: Two choices save the same answer, so a client's pick can show as the other one.",
      "Source: A choice that should open a text box has none, so the client has nowhere to type.",
    ]);
  });

  it("joins several problems on one question with a space", () => {
    const lines = formatFormOptionProblems([
      {
        key: "k",
        condition: null,
        label: "Pick",
        type: "DROPDOWN",
        options: [{ label: "A", value: "X", childOptions: [{ label: "Sub", value: "sub" }] }, { label: "B", value: "X" }],
      },
    ]);
    expect(lines).toEqual([
      "Pick: Two choices save the same answer, so a client's pick can show as the other one. Some choices sit under other choices and are not shown to the client.",
    ]);
  });

  it("names an unlabeled question Untitled question", () => {
    const lines = formatFormOptionProblems([{ key: "k", condition: null, label: null, type: "DROPDOWN", options: [{ label: "A", value: "X" }, { label: "B", value: "X" }] }]);
    expect(lines).toHaveLength(1);
    expect(lines[0].startsWith("Untitled question: ")).toBe(true);
  });

  it("adds a line for a question whose rule waits for a nested choice", () => {
    const lines = formatFormOptionProblems([
      { key: "kind", condition: null, label: "Kind", type: "DROPDOWN", options: [{ label: "A", value: "A" }, { label: "B", value: "B", childOptions: [{ label: "Deep", value: "deep" }] }] },
      { key: "more", condition: { fieldKey: "kind", equals: "deep" }, label: "More", type: "SHORT_TEXT", options: null },
    ]);
    expect(lines).toEqual([
      "Kind: Some choices sit under other choices and are not shown to the client.",
      "More: Its show or hide rule waits for a choice that is not shown to the client, so the rule may not work as intended.",
    ]);
  });
});
