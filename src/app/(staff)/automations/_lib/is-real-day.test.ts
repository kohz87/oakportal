import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { runsListSchema } from "@/server/automations/schemas";
import { isRealDay } from "./is-real-day";

describe("isRealDay", () => {
  it.each(["2026-02-31", "2026-13-01", "2025-02-29", "2026-1-1", "", "yesterday"])("refuses %s", (text) => {
    expect(isRealDay(text)).toBe(false);
  });

  it("accepts a leap day", () => {
    expect(isRealDay("2028-02-29")).toBe(true);
  });

  it("never passes a day the run history would refuse", () => {
    const part = (max: number, width: number) => fc.integer({ min: 0, max }).map((n) => String(n).padStart(width, "0"));
    fc.assert(
      fc.property(part(2100, 4), part(14, 2), part(33, 2), (year, month, day) => {
        const text = year + "-" + month + "-" + day;
        if (isRealDay(text)) expect(runsListSchema.safeParse({ automationId: "a1", since: text }).success).toBe(true);
      }),
    );
  });
});
