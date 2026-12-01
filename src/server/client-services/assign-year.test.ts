import { describe, expect, it } from "vitest";
import { assignServiceSchema } from "./schemas";

const base = { companyId: "c1", serviceVariantId: "v1", startDate: "2026-12-01" };

function yearMessage(year: unknown): string | undefined {
  const result = assignServiceSchema.safeParse({ ...base, engagementStartYearOfAssessment: year });
  return result.error?.issues.find((issue) => issue.path[0] === "engagementStartYearOfAssessment")?.message;
}

describe("assignServiceSchema first year of assessment", () => {
  it("accepts a four-digit year or nothing", () => {
    expect(yearMessage(2027)).toBeUndefined();
    expect(yearMessage(null)).toBeUndefined();
    expect(yearMessage(undefined)).toBeUndefined();
  });
  it("asks for a four-digit year for anything else", () => {
    for (const bad of [Number.NaN, 27, 999, 12345, 2027.5]) expect(yearMessage(bad)).toBe("Enter a four-digit year, such as 2027.");
  });
});
