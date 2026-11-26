import { describe, expect, it } from "vitest";
import { pickRate } from "./pick-rate";
import type { RateCandidate } from "./rate-candidate";

const manual: RateCandidate = { rateType: "MANUAL_RATE", rateDayKey: "2026-11-20", rateScaled: BigInt(130000000) };
const monthly: RateCandidate = { rateType: "MAS_MONTHLY_RATE", rateDayKey: "2026-10-31", rateScaled: BigInt(128000000) };
const daily: RateCandidate = { rateType: "MAS_DAILY_RATE", rateDayKey: "2026-11-25", rateScaled: BigInt(129000000) };

describe("pickRate", () => {
  it("prefers a manual rate for exactly the day", () => {
    expect(pickRate([manual, monthly, daily], "2026-11-20", "MAS_MONTHLY_RATE")).toBe(manual);
  });

  it("prefers the preferred type on or before the day", () => {
    expect(pickRate([manual, monthly, daily], "2026-11-26", "MAS_MONTHLY_RATE")).toBe(monthly);
  });

  it("falls back to the latest rate of any type on or before the day", () => {
    expect(pickRate([manual, daily], "2026-11-26", "MAS_MONTHLY_RATE")).toBe(daily);
  });

  it("ignores rates dated after the day", () => {
    expect(pickRate([daily], "2026-11-24", "MAS_DAILY_RATE")).toBeNull();
    expect(pickRate([], "2026-11-24", "MAS_DAILY_RATE")).toBeNull();
  });
});
