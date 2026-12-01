import { describe, expect, it } from "vitest";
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
