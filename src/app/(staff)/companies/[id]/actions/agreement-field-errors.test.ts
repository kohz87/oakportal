import { describe, expect, it } from "vitest";
import { agreementFieldErrors } from "./agreement-field-errors";

describe("agreementFieldErrors", () => {
  it("a wrong agreement date is one wrong field, not one per service row", () => {
    const failure = { ok: false as const, error: "3 fields need attention", fieldErrors: { agreementDate: ["Enter a valid date."], "items.0.startDate": ["Enter a valid date."], "items.1.startDate": ["Enter a valid date."] } };
    expect(agreementFieldErrors(failure)).toEqual({ ok: false, error: "Enter a valid date.", fieldErrors: { agreementDate: ["Enter a valid date."] } });
  });
  it("other row messages belong to the services list", () => {
    const failure = { ok: false as const, error: "x", fieldErrors: { "items.0.entityCompanyIds": ["Choose the companies this service covers."], termMonths: ["Enter the term."] } };
    expect(agreementFieldErrors(failure).fieldErrors).toEqual({ items: ["Choose the companies this service covers."], termMonths: ["Enter the term."] });
  });
  it("shows the template refusal beside the template choice", () => {
    const failure = { ok: false as const, error: "This is a Word template from Oakcloud.", fieldErrors: { templateIds: ["Engagement letter: Word template."] } };
    expect(agreementFieldErrors(failure).fieldErrors).toEqual({ templateId: ["Engagement letter: Word template."] });
  });
  it("leaves a failure with no field messages alone", () => {
    const failure = { ok: false as const, error: "Sign in to continue.", fieldErrors: {} };
    expect(agreementFieldErrors(failure)).toBe(failure);
  });
});
