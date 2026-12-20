import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readPostedChoice } from "./read-posted-choice";

function choice(over: Partial<FieldChoice> & { value: string; label: string }): FieldChoice {
  return {
    defaultSelected: false,
    requiredSelected: false,
    bodyHtml: null,
    tooltipText: null,
    allowTextInput: false,
    textInputLabel: null,
    textInputPlaceholder: null,
    childSelectionMode: "multiple",
    childOptions: [],
    condition: null,
    stored: over.value,
    ...over,
  };
}

const FRUIT = [
  choice({ value: "apple", label: "Apple" }),
  choice({ value: "pear", label: "Pear" }),
  choice({ value: "other", label: "Other", allowTextInput: true }),
  choice({ value: "must", label: "Must", requiredSelected: true }),
];

function post(pairs: [string, string][]): FormData {
  const form = new FormData();
  for (const [name, value] of pairs) form.append(name, value);
  return form;
}

describe("readPostedChoice", () => {
  it("a single radio pick", () => {
    expect(readPostedChoice(post([["answer:FRUIT", "pear"]]), { key: "FRUIT", type: "SINGLE_CHOICE", options: FRUIT })).toBe("pear");
  });

  it("a pick with Other text", () => {
    const form = post([["answer:FRUIT", "other"], ["detail:FRUIT:2", " Made up "]]);
    expect(readPostedChoice(form, { key: "FRUIT", type: "SINGLE_CHOICE", options: FRUIT })).toEqual({
      value: "other",
      detailText: "Made up",
    });
  });

  it("Other text for an unpicked option is ignored", () => {
    const form = post([["answer:FRUIT", "apple"], ["detail:FRUIT:2", "Ignored"]]);
    expect(readPostedChoice(form, { key: "FRUIT", type: "SINGLE_CHOICE", options: FRUIT })).toBe("apple");
  });

  it("multiple picks keep option order", () => {
    const form = post([["answer:FRUIT", "pear"], ["answer:FRUIT", "apple"]]);
    expect(readPostedChoice(form, { key: "FRUIT", type: "MULTIPLE_CHOICE", options: FRUIT })).toEqual(["apple", "pear", "must"]);
  });

  it("a locked option is added when not posted", () => {
    const form = post([["answer:FRUIT", "apple"]]);
    expect(readPostedChoice(form, { key: "FRUIT", type: "MULTIPLE_CHOICE", options: FRUIT })).toEqual(["apple", "must"]);
  });

  it("nested checkbox picks under a parent", () => {
    const parent = [choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "One" }), choice({ value: "c2", label: "Two" })] })];
    const form = post([["answer:P", "p"], ["child:P:0", "c1"], ["child:P:0", "c2"]]);
    expect(readPostedChoice(form, { key: "P", type: "MULTIPLE_CHOICE", options: parent })).toEqual([{ value: "p", children: ["c1", "c2"] }]);
  });

  it("nested single (radio) pick", () => {
    const parent = [choice({ value: "p", label: "Parent", childSelectionMode: "single", childOptions: [choice({ value: "c1", label: "One" })] })];
    const form = post([["answer:P", "p"], ["child:P:0", "c1"]]);
    expect(readPostedChoice(form, { key: "P", type: "SINGLE_CHOICE", options: parent })).toEqual({ value: "p", children: ["c1"] });
  });

  it("nested Other text", () => {
    const parent = [choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "Other", allowTextInput: true })] })];
    const form = post([["answer:P", "p"], ["child:P:0", "c1"], ["detail:P:0:0", "Made up"]]);
    expect(readPostedChoice(form, { key: "P", type: "SINGLE_CHOICE", options: parent })).toEqual({
      value: "p",
      children: [{ value: "c1", detailText: "Made up" }],
    });
  });

  it("a locked child is added", () => {
    const parent = [choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "Must", requiredSelected: true })] })];
    const form = post([["answer:P", "p"]]);
    expect(readPostedChoice(form, { key: "P", type: "SINGLE_CHOICE", options: parent })).toEqual({ value: "p", children: ["c1"] });
  });

  it("a value not among the options is kept as posted for the validator to refuse", () => {
    expect(readPostedChoice(post([["answer:FRUIT", "kiwi"]]), { key: "FRUIT", type: "SINGLE_CHOICE", options: FRUIT })).toBe("kiwi");
  });

  it("dropdown returns the string", () => {
    expect(readPostedChoice(post([["answer:FRUIT", " Made up town "]]), { key: "FRUIT", type: "DROPDOWN", options: FRUIT })).toBe(
      "Made up town",
    );
  });

  it("text over the limit is read one over it, so the check refuses it and nothing is cut to fit", () => {
    const long = "x".repeat(6000);
    const result = readPostedChoice(post([["answer:FRUIT", long]]), { key: "FRUIT", type: "DROPDOWN", options: FRUIT });
    expect(result).toHaveLength(5001);
  });

  it('"pick one" nested choices with an always-ticked one: the locked one is the pick, whichever other one is posted', () => {
    const parent = choice({
      value: "p",
      label: "Parent",
      childSelectionMode: "single",
      childOptions: [choice({ value: "c1", label: "One" }), choice({ value: "c2", label: "Two", requiredSelected: true, allowTextInput: true })],
    });
    const answer = readPostedChoice(
      post([["answer:Q", "p"], ["child:Q:0", "c1"], ["detail:Q:0:1", "Locked note"]]),
      { key: "Q", type: "SINGLE_CHOICE", options: [parent] },
    );
    expect(answer).toEqual({ value: "p", children: [{ value: "c2", detailText: "Locked note" }] });
  });

  it("a dropdown's typed wording is posted as the stored value", () => {
    const options = [choice({ value: "SGD", label: "SGD - Singapore Dollar" })];
    expect(readPostedChoice(post([["answer:CUR", "SGD - Singapore Dollar"]]), { key: "CUR", type: "DROPDOWN", options })).toBe("SGD");
    expect(readPostedChoice(post([["answer:CUR", "Made up"]]), { key: "CUR", type: "DROPDOWN", options })).toBe("Made up");
  });

  it("a nested choice stored with outer spaces keeps its Other text", () => {
    const parent = choice({ value: "p", label: "Parent", childOptions: [choice({ value: " c1 ", label: "One", allowTextInput: true })] });
    const answer = readPostedChoice(post([["answer:Q", "p"], ["child:Q:0", "c1"], ["detail:Q:0:0", "Made up note"]]), { key: "Q", type: "SINGLE_CHOICE", options: [parent] });
    expect(answer).toEqual({ value: "p", children: [{ value: "c1", detailText: "Made up note" }] });
  });
});
