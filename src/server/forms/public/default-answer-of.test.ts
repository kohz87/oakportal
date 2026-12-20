import { describe, expect, it } from "vitest";
import { defaultAnswerOf } from "./default-answer-of";
import type { PublicFormField } from "./public-form-view";

const field = (over: Record<string, unknown>) => ({ key: "k", type: "SINGLE_CHOICE", isReadOnly: false, options: [], ...over }) as unknown as PublicFormField;
const options = [{ value: "a", label: "A", defaultSelected: false }, { value: "b", label: "B", defaultSelected: true }];

describe("defaultAnswerOf", () => {
  it("gives the preselected choice of a single choice question", () => {
    expect(defaultAnswerOf(field({ options }))).toBe("b");
  });
  it("gives the preselected choices of a multiple choice question as a list", () => {
    expect(defaultAnswerOf(field({ type: "MULTIPLE_CHOICE", options: [...options, { value: "c", label: "C", requiredSelected: true }] }))).toEqual(["b", "c"]);
  });
  it("gives null when nothing is preselected, for a read-only question and for a text question", () => {
    expect(defaultAnswerOf(field({ options: [options[0]] }))).toBeNull();
    expect(defaultAnswerOf(field({ options, isReadOnly: true }))).toBeNull();
    expect(defaultAnswerOf(field({ type: "SHORT_TEXT" }))).toBeNull();
  });
});
