import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { ChoiceAnswerEntry } from "./choice-answer-types";
import { checkChoiceEntry } from "./check-choice-entry";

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

function entry(over: Partial<ChoiceAnswerEntry> & { value: string }): ChoiceAnswerEntry {
  return { detailText: "", children: [], ...over };
}

describe("checkChoiceEntry", () => {
  it("Other text missing gives the fill-in message", () => {
    const option = choice({ value: "other", label: "Other", allowTextInput: true });
    expect(checkChoiceEntry(option, entry({ value: "other" }))).toBe('Fill in the box for "Other".');
  });

  it("Other text present passes", () => {
    const option = choice({ value: "other", label: "Other", allowTextInput: true });
    expect(checkChoiceEntry(option, entry({ value: "other", detailText: "Made up" }))).toBeNull();
  });

  it("an option without the Other box ignores text", () => {
    const option = choice({ value: "plain", label: "Plain" });
    expect(checkChoiceEntry(option, entry({ value: "plain", detailText: "text" }))).toBeNull();
  });

  it("an unknown child is refused", () => {
    const option = choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "Child" })] });
    expect(checkChoiceEntry(option, entry({ value: "p", children: [entry({ value: "zz" })] }))).toBe("Choose from the list.");
  });

  it("single mode with two children is refused", () => {
    const option = choice({
      value: "p",
      label: "Parent",
      childSelectionMode: "single",
      childOptions: [choice({ value: "c1", label: "One" }), choice({ value: "c2", label: "Two" })],
    });
    const picks = entry({ value: "p", children: [entry({ value: "c1" }), entry({ value: "c2" })] });
    expect(checkChoiceEntry(option, picks)).toBe('"Parent" allows one choice only.');
  });

  it("a required child that is missing is refused", () => {
    const option = choice({
      value: "p",
      label: "Parent",
      childOptions: [choice({ value: "c1", label: "Must", requiredSelected: true })],
    });
    expect(checkChoiceEntry(option, entry({ value: "p" }))).toBe('"Must" must stay ticked.');
    expect(checkChoiceEntry(option, entry({ value: "p", children: [entry({ value: "c2" })] }))).toBe(
      "Choose from the list.",
    );
    const withoutRequired = choice({
      value: "p",
      label: "Parent",
      childOptions: [choice({ value: "c1", label: "Must", requiredSelected: true }), choice({ value: "c2", label: "Two" })],
    });
    expect(checkChoiceEntry(withoutRequired, entry({ value: "p", children: [entry({ value: "c2" })] }))).toBe(
      '"Must" must stay ticked.',
    );
  });

  it("a child Other box needs text", () => {
    const option = choice({
      value: "p",
      label: "Parent",
      childOptions: [choice({ value: "c1", label: "Other child", allowTextInput: true })],
    });
    expect(checkChoiceEntry(option, entry({ value: "p", children: [entry({ value: "c1" })] }))).toBe(
      'Fill in the box for "Other child".',
    );
  });

  it("children of a plain option are refused", () => {
    const option = choice({ value: "plain", label: "Plain" });
    expect(checkChoiceEntry(option, entry({ value: "plain", children: [entry({ value: "c1" })] }))).toBe(
      "Choose from the list.",
    );
  });

  it('"pick one" with two always-ticked choices asks only for the first, and a nested value with outer spaces matches', () => {
    const option = choice({
      value: "p",
      label: "Parent",
      childSelectionMode: "single",
      childOptions: [choice({ value: "c1", label: "One", requiredSelected: true }), choice({ value: " c2 ", label: "Two", requiredSelected: true })],
    });
    expect(checkChoiceEntry(option, entry({ value: "p", children: [entry({ value: "c1" })] }))).toBeNull();
    expect(checkChoiceEntry(option, entry({ value: "p", children: [entry({ value: "c2" })] }))).toBe('"One" must stay ticked.');
    const plain = choice({ value: "q", label: "Q", childOptions: [choice({ value: " c3 ", label: "Three" })] });
    expect(checkChoiceEntry(plain, entry({ value: "q", children: [entry({ value: "c3" })] }))).toBeNull();
  });
});
