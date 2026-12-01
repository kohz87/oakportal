import { describe, expect, it } from "vitest";
import { agreementDraftBodySchema } from "./schemas";

function termMessage(termMonths: unknown): string | undefined {
  const result = agreementDraftBodySchema.safeParse({ termMonths });
  return result.error?.issues.find((issue) => issue.path[0] === "termMonths")?.message;
}

describe("agreement term in months", () => {
  it("accepts a positive whole number up to 120, and 12 when not given", () => {
    expect(termMessage(12)).toBeUndefined();
    expect(termMessage(120)).toBeUndefined();
    expect(termMessage(undefined)).toBeUndefined();
  });
  it("asks for a positive whole number for blank text, zero, negatives and fractions", () => {
    for (const bad of [Number.NaN, 0, -3, 1.5]) expect(termMessage(bad)).toBe("Enter the term as a whole number of months, at least 1.");
  });
  it("caps the term at 120 months", () => {
    expect(termMessage(121)).toBe("The term is at most 120 months.");
  });
});
