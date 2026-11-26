import { describe, expect, it } from "vitest";
import { parseMasDaily } from "./parse-mas-daily";

// A made-up response: one record per day, dated by end_of_day.
const SAMPLE = {
  elements: [
    { end_of_day: "2026-11-24", preliminary: "0", usd_sgd: "1.2950", eur_sgd: "1.5100" },
    { end_of_day: "2026-11-25", preliminary: "0", usd_sgd: "1.2990" },
    { end_of_day: "not-a-day", preliminary: "0", usd_sgd: "9.9999" },
  ],
};

describe("parseMasDaily", () => {
  it("reads every record that has a valid day", () => {
    const rates = parseMasDaily(SAMPLE);
    expect(rates.filter((r) => r.sourceCurrency === "USD").map((r) => [r.rateDayKey, r.rateScaled])).toEqual([
      ["2026-11-24", BigInt(129500000)],
      ["2026-11-25", BigInt(129900000)],
    ]);
    expect(rates.every((r) => r.rateType === "MAS_DAILY_RATE")).toBe(true);
    expect(rates.some((r) => r.rateScaled === BigInt(999990000))).toBe(false);
  });
});
