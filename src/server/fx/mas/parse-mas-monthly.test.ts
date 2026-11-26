import { describe, expect, it } from "vitest";
import { parseMasMonthly } from "./parse-mas-monthly";

// A made-up response in the documented MAS gateway shape: one element per month, SGD per unit or per 100 units.
const SAMPLE = {
  name: "exchange_rates_end_of_period_monthly",
  elements: [
    {
      end_of_month: "2026-10",
      preliminary: "0",
      usd_sgd: "1.2700",
      jpy_sgd_100: "0.8500",
      myr_sgd_100: "30.1000",
      eur_sgd: "n.a.",
    },
  ],
};

describe("parseMasMonthly", () => {
  it("dates each rate the last day of the month and divides per-100 quotes", () => {
    const rates = parseMasMonthly(SAMPLE);
    const usd = rates.find((r) => r.sourceCurrency === "USD");
    expect(usd).toEqual({
      sourceCurrency: "USD",
      rateDayKey: "2026-10-31",
      rateType: "MAS_MONTHLY_RATE",
      rateScaled: BigInt(127000000),
      isPreliminary: false,
    });
    expect(rates.find((r) => r.sourceCurrency === "JPY")?.rateScaled).toBe(BigInt(850000));
    expect(rates.find((r) => r.sourceCurrency === "MYR")?.rateScaled).toBe(BigInt(30100000));
  });

  it("skips fields that are not numbers", () => {
    expect(parseMasMonthly(SAMPLE).some((r) => r.sourceCurrency === "EUR")).toBe(false);
  });

  it("returns nothing for an empty response", () => {
    expect(parseMasMonthly({ name: "x", elements: [] })).toEqual([]);
  });

  it("marks preliminary periods", () => {
    const rates = parseMasMonthly({ elements: [{ end_of_month: "2026-10", preliminary: "1", usd_sgd: "1.3" }] });
    expect(rates[0].isPreliminary).toBe(true);
  });
});
