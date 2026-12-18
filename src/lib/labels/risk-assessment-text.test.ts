import { describe, expect, it } from "vitest";
import { riskAssessmentText } from "./risk-assessment-text";

describe("riskAssessmentText", () => {
  it("says Not assessed for an unrated company", () => {
    expect(riskAssessmentText("NOT_RATED")).toBe("Not assessed");
  });
  it("says Low risk for a low rating", () => {
    expect(riskAssessmentText("LOW")).toBe("Low risk");
  });
  it("says High risk for a high rating", () => {
    expect(riskAssessmentText("HIGH")).toBe("High risk");
  });
});
