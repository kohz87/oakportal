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
    expect(normalizeStageOutcome("COMPANY_PROFILE", { type: "COMPANY", companyId: "c1" })).toEqual({
      type: "COMPANY",
      companyId: "c1",
      generatedDocumentId: null,
      esigningEnvelopeId: null,
    });
  });
});
