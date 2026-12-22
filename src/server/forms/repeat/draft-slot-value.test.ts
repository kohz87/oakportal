import { describe, expect, it } from "vitest";
import type { AnswerField } from "@/server/forms/answer-types";
import { validateFieldAnswer } from "@/server/forms/validate-field-answer";
import { draftSlotValue } from "./draft-slot-value";

const multi = { key: "pick", type: "MULTIPLE_CHOICE", choices: ["a", "other"], isIdNumber: false } as unknown as AnswerField;

describe("draftSlotValue for a multiple choice that failed its check", () => {
  it("keeps the picks that are still on offer, with their Other text", () => {
    const raw = ["a", { value: "other", detailText: "Made up" }, { value: "gone", detailText: "x" }, "missing"];
    expect(draftSlotValue(multi, raw, { value: null, error: "Pick at least 3." }, "")).toEqual(["a", { value: "other", detailText: "Made up" }]);
  });
});

describe("draftSlotValue for an ID number asked again", () => {
  const marker = { masked: "Not valid, asked again", cleared: true };
  const id = (isRequired: boolean) => ({ key: "nric", type: "SHORT_TEXT", choices: [], isIdNumber: true, isRequired }) as unknown as AnswerField;
  const blank = { value: null, error: null };
  it("lets an optional ID be left blank after it was asked once", () => {
    expect(draftSlotValue(id(false), "", blank, marker)).toBe("");
  });
  it("keeps asking a required ID", () => {
    expect(draftSlotValue(id(true), "", blank, marker)).toEqual(marker);
  });
  it("still keeps a saved ID when the box is left blank", () => {
    const saved = { encrypted: "abc", masked: "S****67D" };
    expect(draftSlotValue(id(false), "", blank, saved)).toEqual(saved);
  });
  it("lets an optional ID dropped for an out-of-date page be left blank once it was shown again", () => {
    const dropped = { masked: "Saved ID dropped, asked again", cleared: true };
    expect(draftSlotValue(id(false), "", blank, dropped)).toBe("");
    expect(draftSlotValue(id(true), "", blank, dropped)).toEqual(dropped);
  });
});

describe("draftSlotValue for an ID number typed wrong", () => {
  const nric = { key: "nric", label: "Passport/FIN/NRIC number", type: "SHORT_TEXT", choices: [], isIdNumber: true, isRequired: true } as unknown as AnswerField;
  it("keeps the reason, never the number, for a wrong check letter", () => {
    const result = validateFieldAnswer(nric, "S1234567A");
    const slot = draftSlotValue(nric, "S1234567A", result, "");
    expect(slot).toEqual({ masked: "Not valid, asked again", cleared: true, reason: "check-letter" });
    expect(JSON.stringify(slot)).not.toContain("1234567");
  });
  it("says invalid for a number of the wrong shape", () => {
    const slot = draftSlotValue(nric, "1", validateFieldAnswer(nric, "1"), "");
    expect(slot).toMatchObject({ cleared: true, reason: "invalid" });
  });
});
