
import { describe, expect, it } from "vitest";
import { milestoneExpressionSchema } from "./date-expression-schema";
import { recurrenceSchema } from "./recurrence-schema";

describe("milestoneExpressionSchema", () => {
  it("accepts the expressions the statutory presets use", () => {
    expect(milestoneExpressionSchema.safeParse({ kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 3 }).success).toBe(true);
    expect(milestoneExpressionSchema.safeParse({ kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month: 11, day: 30 }).success).toBe(true);
  });
  it("rejects unknown keys, bad days and unknown kinds", () => {
    expect(milestoneExpressionSchema.safeParse({ kind: "DAY_OF_MONTH", day: 32 }).success).toBe(false);
    expect(milestoneExpressionSchema.safeParse({ kind: "SOURCE", source: { kind: "CYCLE_END" }, extra: 1 }).success).toBe(false);
    expect(milestoneExpressionSchema.safeParse({ kind: "EXECUTE", code: "x" }).success).toBe(false);
  });
  it("accepts a COALESCE of candidates and rejects an empty one", () => {
    expect(milestoneExpressionSchema.safeParse({ kind: "COALESCE", candidates: [{ kind: "SOURCE", source: { kind: "CYCLE_END" } }] }).success).toBe(true);
    expect(milestoneExpressionSchema.safeParse({ kind: "COALESCE", candidates: [] }).success).toBe(false);
  });
  it("rejects an offset beyond 3660 days", () => {
    expect(milestoneExpressionSchema.safeParse({ kind: "ADD", offset: 3661, unit: "CALENDAR_DAY" }).success).toBe(false);
  });
});

describe("recurrenceSchema", () => {
  it("accepts the stored recurrence kinds and rejects an empty object", () => {
    expect(recurrenceSchema.safeParse({ schemaVersion: 1, kind: "QUARTERLY" }).success).toBe(true);
    expect(recurrenceSchema.safeParse({ schemaVersion: 1, kind: "CUSTOM", interval: 2, unit: "MONTH" }).success).toBe(true);
    expect(recurrenceSchema.safeParse({}).success).toBe(false);
  });
});
