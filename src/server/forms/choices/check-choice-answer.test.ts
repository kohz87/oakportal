import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { checkChoiceAnswer, type ChoiceAnswerField } from "./check-choice-answer";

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

const FRUIT: FieldChoice[] = [
  choice({ value: "apple", label: "Apple" }),
  choice({ value: "pear", label: "Pear" }),
  choice({ value: "other", label: "Other", allowTextInput: true }),
];

function field(over: Partial<ChoiceAnswerField> = {}): ChoiceAnswerField {
  return { type: "SINGLE_CHOICE", label: "Fruit", isRequired: false, options: FRUIT, minSelected: null, allowCustom: false, ...over };
}

const NO_ANSWERS = {};

describe("checkChoiceAnswer", () => {
  it("a single pick returns its stored value", () => {
    expect(checkChoiceAnswer(field(), "apple", NO_ANSWERS, [])).toEqual({ value: "apple", error: null });
  });

  it("a trimmed pick returns the stored value", () => {
    expect(checkChoiceAnswer(field(), "  pear ", NO_ANSWERS, []).value).toBe("pear");
  });

  it("an unknown pick is refused (single)", () => {
    expect(checkChoiceAnswer(field(), "kiwi", NO_ANSWERS, [])).toEqual({ value: null, error: "Choose one of the options." });
  });

  it('an unknown pick is refused (multiple, "Choose from the list.")', () => {
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE" }), ["kiwi"], NO_ANSWERS, []);
    expect(result).toEqual({ value: null, error: "Choose from the list." });
  });

  it("a pick whose rule fails is refused", () => {
    const gated = [choice({ value: "apple", label: "Apple", condition: { fieldKey: "x", operator: "equals", value: "y" } })];
    const result = checkChoiceAnswer(field({ options: gated }), "apple", { x: "n" }, [{ key: "x" }]);
    expect(result.error).toBe('"Apple" is not available with your other answers.');
  });

  it("an always-ticked choice whose rule fails is left out, not refused", () => {
    const options = [
      choice({ value: "must", label: "Must", requiredSelected: true, condition: { fieldKey: "x", operator: "equals", value: "y" } }),
      choice({ value: "a", label: "A" }),
    ];
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", options }), ["must", "a"], { x: "n" }, [{ key: "x" }]);
    expect(result).toEqual({ value: ["a"], error: null });
    expect(checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", options }), ["must", "a"], { x: "y" }, [{ key: "x" }]).value).toEqual(["must", "a"]);
  });

  it("a required question whose only choice is an always-ticked one that is not on offer is not asked for", () => {
    const options = [choice({ value: "must", label: "Must", requiredSelected: true, condition: { fieldKey: "x", operator: "equals", value: "y" } })];
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", isRequired: true, options }), ["must"], { x: "n" }, [{ key: "x" }]);
    expect(result).toEqual({ value: null, error: null });
  });

  it("a required question whose ordinary choices are all ruled out asks for nothing, with nothing posted", () => {
    const options = [choice({ value: "a", label: "A", condition: { fieldKey: "x", operator: "equals", value: "y" } })];
    expect(checkChoiceAnswer(field({ type: "SINGLE_CHOICE", isRequired: true, options }), "", { x: "n" }, [{ key: "x" }])).toEqual({ value: null, error: null });
    expect(checkChoiceAnswer(field({ type: "SINGLE_CHOICE", isRequired: true, options }), "", { x: "y" }, [{ key: "x" }]).error).toBe("This question is required.");
  });

  it("a dropdown lists every choice, so a choice's own show rule does not refuse it", () => {
    const gated = [choice({ value: "a", label: "A", condition: { fieldKey: "x", operator: "equals", value: "y" } })];
    expect(checkChoiceAnswer(field({ type: "DROPDOWN", options: gated }), "a", { x: "n" }, [{ key: "x" }])).toEqual({ value: "a", error: null });
  });

  it("a dropdown choice that carries an Other box is a plain pick (the box is never shown)", () => {
    const result = checkChoiceAnswer(field({ type: "DROPDOWN" }), "other", NO_ANSWERS, []);
    expect(result).toEqual({ value: "other", error: null });
  });

  it("a dropdown that takes its own answer turns a typed wording back into the stored value", () => {
    const options = [choice({ value: "SG", label: "Singapore" })];
    expect(checkChoiceAnswer(field({ type: "DROPDOWN", options, allowCustom: true }), "Singapore", NO_ANSWERS, []).value).toBe("SG");
    expect(checkChoiceAnswer(field({ type: "DROPDOWN", options, allowCustom: true }), "Made up town", NO_ANSWERS, []).value).toBe("Made up town");
  });

  it("Other text is kept in the stored shape", () => {
    expect(checkChoiceAnswer(field(), { value: "other", detailText: " Made up " }, NO_ANSWERS, []).value).toEqual({
      value: "other",
      detailText: "Made up",
    });
  });

  it("Other pick without text is refused", () => {
    expect(checkChoiceAnswer(field(), "other", NO_ANSWERS, []).error).toBe('Fill in the box for "Other".');
  });

  it("nested picks are kept under the parent", () => {
    const parent = [choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "Child" })] })];
    const result = checkChoiceAnswer(field({ options: parent }), { value: "p", children: ["c1"] }, NO_ANSWERS, []);
    expect(result).toEqual({ value: { value: "p", children: ["c1"] }, error: null });
  });

  it("children of an unpicked parent are dropped", () => {
    const parent = [choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c1", label: "Child" })] })];
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", options: parent }), ["apple"], NO_ANSWERS, []);
    expect(result.error).toBe("Choose from the list.");
  });

  it("a missing required option is refused", () => {
    const options = [choice({ value: "must", label: "Must", requiredSelected: true }), choice({ value: "a", label: "A" })];
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", options }), ["a"], NO_ANSWERS, []);
    expect(result.error).toBe('"Must" must stay ticked.');
  });

  it("minimum ticks counts distinct top-level picks only", () => {
    const result = checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", minSelected: 2 }), ["apple", "apple"], NO_ANSWERS, []);
    expect(result.error).toBe('Choose at least 2 for "Fruit".');
  });

  it("minimum ticks applies to an optional question once something is ticked", () => {
    expect(checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", minSelected: 2 }), ["apple"], NO_ANSWERS, []).error).not.toBeNull();
  });

  it("an empty optional question with a minimum passes", () => {
    expect(checkChoiceAnswer(field({ type: "MULTIPLE_CHOICE", minSelected: 2 }), [], NO_ANSWERS, [])).toEqual({
      value: null,
      error: null,
    });
  });

  it("an empty required question gives the required message", () => {
    expect(checkChoiceAnswer(field({ isRequired: true }), "", NO_ANSWERS, []).error).not.toBeNull();
  });

  it("custom dropdown keeps typed text", () => {
    const result = checkChoiceAnswer(field({ type: "DROPDOWN", allowCustom: true }), "Made up town", NO_ANSWERS, []);
    expect(result).toEqual({ value: "Made up town", error: null });
  });

  it("custom dropdown maps a typed label to its value", () => {
    const result = checkChoiceAnswer(field({ type: "DROPDOWN", allowCustom: true }), "Apple", NO_ANSWERS, []);
    expect(result.value).toBe("apple");
  });

  it("dropdown without custom refuses typed text", () => {
    expect(checkChoiceAnswer(field({ type: "DROPDOWN" }), "Made up town", NO_ANSWERS, []).error).toBe("Choose one of the options.");
  });

  it("custom text over 500 characters is refused", () => {
    const text = "x".repeat(501);
    expect(checkChoiceAnswer(field({ type: "DROPDOWN", allowCustom: true }), text, NO_ANSWERS, []).error).not.toBeNull();
  });

  it("a draft-style answer object round trips", () => {
    const draft = { value: "other", detailText: "Made up" };
    const once = checkChoiceAnswer(field(), draft, NO_ANSWERS, []).value;
    expect(checkChoiceAnswer(field(), once, NO_ANSWERS, []).value).toEqual(draft);
  });

  it("a half-finished save asks for no Other text and no minimum", () => {
    const multiple = field({ type: "MULTIPLE_CHOICE" });
    expect(checkChoiceAnswer({ ...multiple, minSelected: 2 }, ["apple"], NO_ANSWERS, [], true)).toEqual({ value: ["apple"], error: null });
    expect(checkChoiceAnswer(multiple, ["other"], NO_ANSWERS, [], true).error).toBeNull();
    expect(checkChoiceAnswer(multiple, ["other"], NO_ANSWERS, [], false).error).toBe('Fill in the box for "Other".');
  });
});
