import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { normalizeStageOutcome } from "./stage-outcome-rules";

describe("normalizeStageOutcome", () => {
  it("takes no outcome on a manual stage", () => {
    expect(normalizeStageOutcome("MANUAL", undefined)).toBeNull();
    expect(() => normalizeStageOutcome("MANUAL", { type: "COMPANY", companyId: "c1" })).toThrow(ValidationError);
  });

  it("needs an outcome of the stage's own type", () => {
    expect(() => normalizeStageOutcome("COMPANY_PROFILE", undefined)).toThrow(ValidationError);
    expect(() => normalizeStageOutcome("COMPANY_PROFILE", { type: "ESIGNING_ENVELOPE", esigningEnvelopeId: "e1" })).toThrow(ValidationError);
  });

  it("needs the record the outcome links to", () => {
    expect(() => normalizeStageOutcome("COMPANY_PROFILE", { type: "COMPANY" })).toThrow(ValidationError);
    // The message is bound to the record field, so a form shows it under that field.
    let caught: unknown;
    try {
      normalizeStageOutcome("DOCUMENT_GENERATION", { type: "GENERATED_DOCUMENT" });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as ValidationError).fieldErrors).toHaveProperty("recordId");
    expect(() => normalizeStageOutcome("DOCUMENT_GENERATION", { type: "GENERATED_DOCUMENT" })).toThrow(ValidationError);
    expect(normalizeStageOutcome("COMPANY_PROFILE", { type: "COMPANY", companyId: "c1" })).toEqual({
      type: "COMPANY",
      companyId: "c1",
      generatedDocumentId: null,
      esigningEnvelopeId: null,
    });
  });
});
