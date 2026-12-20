import { describe, expect, it } from "vitest";
import { isAnswerRequired } from "./is-answer-required";

describe("isAnswerRequired", () => {
  it("never requires the two imported list questions", () => {
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "SHORT_TEXT", inputType: "shareholding_list" })).toBe(false);
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "SHORT_TEXT", inputType: "position_list" })).toBe(false);
  });
  it("still requires an ordinary required question, and never a read-only or hidden one", () => {
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "SHORT_TEXT", inputType: "email" })).toBe(true);
    expect(isAnswerRequired({ isRequired: true, isReadOnly: true, type: "SHORT_TEXT" })).toBe(false);
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "HIDDEN" })).toBe(false);
  });
});
