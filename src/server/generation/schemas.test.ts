import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "./schemas";

const base = { templateIds: ["t1"], companyIds: ["c1"] };

describe("batch master values", () => {
  it("keeps 500 characters for ordinary keys", () => {
    expect(startGenerationBatchSchema.safeParse({ ...base, masterValues: { "custom.venue": "a".repeat(500) } }).success).toBe(true);
    expect(startGenerationBatchSchema.safeParse({ ...base, masterValues: { "custom.venue": "a".repeat(501) } }).success).toBe(false);
  });
  it("allows up to 5,000 characters for the numbered resolutions only", () => {
    expect(startGenerationBatchSchema.safeParse({ ...base, masterValues: { "resolution.items": "a".repeat(5000) } }).success).toBe(true);
    expect(startGenerationBatchSchema.safeParse({ ...base, masterValues: { "resolution.items": "a".repeat(5001) } }).success).toBe(false);
  });
});

describe("a time box holds a time of day", () => {
  const withTime = (value: string) => ({ ...base, masterValues: { "custom.agm_time": value } });
  it("accepts real wording, and a blank value", () => {
    for (const value of ["14:00", "10:30am", "10.00 a.m.", "2.30 p.m.", "1400 hrs", ""]) expect(startGenerationBatchSchema.safeParse(withTime(value)).success).toBe(true);
  });
  it("refuses text that is not a time, naming the box", () => {
    const result = startGenerationBatchSchema.safeParse(withTime("abc"));
    expect(result.success).toBe(false);
    const issue = !result.success ? result.error.issues[0] : undefined;
    expect(issue?.path).toEqual(["masterValues", "custom.agm_time"]);
    expect(issue?.message).toBe("Enter a time like 14:30 or 2:30pm.");
  });
  it("does not judge boxes that are not times", () => {
    expect(startGenerationBatchSchema.safeParse({ ...base, masterValues: { "custom.venue": "abc" } }).success).toBe(true);
  });
  it("covers the agent's answers too (they are parsed with the same masterValues schema)", () => {
    expect(() => parseOrThrow(startGenerationBatchSchema.shape.masterValues, { "custom.agm_time": "abc" })).toThrow(ValidationError);
    expect(parseOrThrow(startGenerationBatchSchema.shape.masterValues, { "custom.agm_time": "2.30 p.m." })).toEqual({ "custom.agm_time": "2.30 p.m." });
  });
});
