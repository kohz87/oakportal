// Publishing is refused for duplicate choice values and for rules on a nested choice, and for nothing else about choices.
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertFormPublishableChoices } from "@/server/forms/assert-form-publishable-choices";

type Question = { key: string; label: string | null; type: string; options: unknown; condition: unknown };

const plain: Question = { key: "country", label: "Country", type: "DROPDOWN", options: [{ label: "Singapore", value: "SG" }], condition: null };

const duplicate: Question = {
  key: "size",
  label: "Size",
  type: "DROPDOWN",
  options: [
    { label: "Small", value: "X" },
    { label: "Large", value: "X" },
  ],
  condition: null,
};

const nestedController: Question = {
  key: "declare",
  label: "Declaration",
  type: "SINGLE_CHOICE",
  options: [{ label: "Yes", value: "Yes", childOptions: [{ label: "Sub", value: "Sub" }] }, { label: "No", value: "No" }],
  condition: null,
};

const ruleOnNested: Question = {
  key: "details",
  label: "Details",
  type: "SHORT_TEXT",
  options: null,
  condition: { fieldKey: "declare", equals: "Sub" },
};

describe("assertFormPublishableChoices", () => {
  it("passes a clean form", () => {
    expect(() => assertFormPublishableChoices([plain])).not.toThrow();
  });

  it("refuses two choices that save the same answer, in plain words", () => {
    expect(() => assertFormPublishableChoices([duplicate])).toThrow(ValidationError);
    expect(() => assertFormPublishableChoices([duplicate])).toThrow(
      "Publishing is blocked: Size has choices that save the same answer. Add one of them again as a new line with different wording, save, then remove the old line.",
    );
  });

  it("refuses a rule that depends on a nested choice, in plain words", () => {
    expect(() => assertFormPublishableChoices([nestedController, ruleOnNested])).toThrow(ValidationError);
    expect(() => assertFormPublishableChoices([nestedController, ruleOnNested])).toThrow(
      "Publishing is blocked: Details has a show or hide rule that depends on a choice that is not shown. Change the rule first.",
    );
  });

  it("names up to three questions and says how many more", () => {
    const many = [1, 2, 3, 4].map((n) => ({ ...duplicate, key: "d" + n, label: "Q" + n }));
    expect(() => assertFormPublishableChoices(many)).toThrow(
      "Publishing is blocked: Q1, Q2, Q3 and 1 more have choices that save the same answer. Add one of them again as a new line with different wording, save, then remove the old line.",
    );
  });

  it("reports duplicate values before a nested rule", () => {
    expect(() => assertFormPublishableChoices([duplicate, nestedController, ruleOnNested])).toThrow("choices that save the same answer");
  });

  it("does not block a text box, nested choices or a choice rule on their own", () => {
    const textBox: Question = {
      key: "other",
      label: "Other",
      type: "DROPDOWN",
      options: [{ label: "Other", value: "other", allowTextInput: true }],
      condition: null,
    };
    const nestedOnly: Question = {
      key: "pick",
      label: "Pick",
      type: "DROPDOWN",
      options: [{ label: "Pick", value: "pick", childOptions: [{ label: "Sub", value: "sub" }] }],
      condition: null,
    };
    const choiceRule: Question = {
      key: "show",
      label: "Show",
      type: "DROPDOWN",
      options: [{ label: "Show", value: "show", condition: { fieldKey: "country", equals: "SG" } }],
      condition: null,
    };
    expect(() => assertFormPublishableChoices([textBox, nestedOnly, choiceRule])).not.toThrow();
  });
});
