import { describe, expect, it } from "vitest";
import { normalYearOfAssessment } from "./normal-year-of-assessment";

describe("normalYearOfAssessment", () => {
  it("is the year after the financial period ends", () => {
    expect(normalYearOfAssessment("2025-05-31")).toBe(2026);
    expect(normalYearOfAssessment("2026-03-31")).toBe(2027);
  });
});
