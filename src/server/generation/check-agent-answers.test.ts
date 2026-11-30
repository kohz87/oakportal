import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { checkAgentAnswers } from "./check-agent-answers";
import { isPersonOnlyAnswerKey } from "./is-person-only-answer-key";

const NEEDED = ["meeting.date", "meeting.note", "director.name", "director.nric"];

describe("checkAgentAnswers", () => {
  it("passes answers for keys the template asks for", () => {
    expect(() => checkAgentAnswers(NEEDED, { "meeting.date": "2026-11-30", "director.name": "Mei Ling Tan" })).not.toThrow();
  });

  it("refuses a key the template does not ask for", () => {
    expect(() => checkAgentAnswers(NEEDED, { "company.name": "Kopi Lane" })).toThrow(ValidationError);
  });

  it("refuses an ID-number key even when the template asks for it", () => {
    expect(() => checkAgentAnswers(NEEDED, { "director.nric": "S0000000A" })).toThrow("A person fills ID numbers");
  });

  it("refuses an NRIC-shaped value under an ordinary key", () => {
    expect(() => checkAgentAnswers(NEEDED, { "meeting.note": "Signed by S0000000A" })).toThrow(ValidationError);
  });

  it("refuses a passport-style value", () => {
    expect(() => checkAgentAnswers(NEEDED, { "meeting.note": "Passport K1234567" })).toThrow(ValidationError);
  });

  it("refuses a secret pasted as a value", () => {
    expect(() => checkAgentAnswers(NEEDED, { "meeting.note": "whsec_test" })).toThrow(ValidationError);
  });
});

describe("isPersonOnlyAnswerKey", () => {
  it("marks bare and dotted ID-number keys", () => {
    for (const key of ["idNumber", "director.nric", "passportNo", "shareholder.idNumber"]) {
      expect(isPersonOnlyAnswerKey(key)).toBe(true);
    }
  });

  it("marks digit-suffixed, compound and IC keys", () => {
    for (const key of ["passport2", "director_nric_2", "nricOfDirector", "icNumber", "myIC", "finNo", "signatory_ic"]) {
      expect(isPersonOnlyAnswerKey(key)).toBe(true);
    }
  });

  it("leaves ordinary and masked keys alone", () => {
    for (const key of ["director.name", "meeting.date", "idNumberLast4", "validNumber", "company.uen", "final.date", "topic"]) {
      expect(isPersonOnlyAnswerKey(key)).toBe(false);
    }
  });
});
