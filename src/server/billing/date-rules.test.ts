import { describe, expect, it } from "vitest";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { listRatesSchema } from "@/server/fx/schemas";
import { billingFilterSchema, deferOccurrenceSchema, generateBillingSchema } from "./schemas";

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (offset: number) => singaporeDayKey(new Date(Date.now() + offset * DAY_MS));
const defer = (date: string) => deferOccurrenceSchema.safeParse({ id: "o1", date, reason: "Client asked to wait" });

describe("deferOccurrenceSchema date", () => {
  it("refuses today and earlier days, with a plain message on the date", () => {
    for (const bad of [day(0), day(-1), "2020-01-01"]) {
      const result = defer(bad);
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => [issue.path.join("."), issue.message])).toEqual([["date", "Choose a date after today."]]);
    }
  });
  it("accepts tomorrow and later", () => {
    expect(defer(day(1)).success).toBe(true);
    expect(defer("2099-06-01").success).toBe(true);
  });
});

describe("reversed date ranges are refused", () => {
  it("in the billing filter", () => {
    const bad = billingFilterSchema.safeParse({ from: "2026-12-01", to: "2026-01-01" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["to"]);
    expect(billingFilterSchema.safeParse({ from: "2026-01-01", to: "2026-12-01" }).success).toBe(true);
    expect(billingFilterSchema.safeParse({ from: "2026-01-01" }).success).toBe(true);
  });
  it("when generating billing", () => {
    expect(generateBillingSchema.safeParse({ from: "2026-12-01", to: "2026-01-01" }).success).toBe(false);
    expect(generateBillingSchema.safeParse({ from: "2026-01-01", to: "2026-12-01" }).success).toBe(true);
  });
  it("in the exchange-rate filter", () => {
    expect(listRatesSchema.safeParse({ from: "2026-12-01", to: "2026-01-01" }).success).toBe(false);
    expect(listRatesSchema.safeParse({ from: "2026-01-01", to: "2026-01-01" }).success).toBe(true);
  });
});
