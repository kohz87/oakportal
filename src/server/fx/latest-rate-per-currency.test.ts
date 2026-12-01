import { describe, expect, it } from "vitest";
import type { ExchangeRateDto } from "./to-rate-dto";
import { latestRatePerCurrency } from "./latest-rate-per-currency";

const rate = (over: Partial<ExchangeRateDto>): ExchangeRateDto => ({
  id: "r", sourceCurrency: "USD", targetCurrency: "SGD", rate: "1.30000000", inverseRate: "0.76923077", rateDayKey: "2026-09-01", rateType: "MAS_MONTHLY_RATE",
  sourceLabel: "MAS monthly", isManual: false, manualReason: null, ...over,
});

describe("latestRatePerCurrency", () => {
  it("keeps the newest rate of each currency, in currency order", () => {
    const rows = [
      rate({ id: "usd-old", rateDayKey: "2026-08-01" }),
      rate({ id: "usd-new", rateDayKey: "2026-09-01" }),
      rate({ id: "eur", sourceCurrency: "EUR", rateDayKey: "2026-07-01" }),
    ];
    expect(latestRatePerCurrency(rows).map((r) => r.id)).toEqual(["eur", "usd-new"]);
  });
  it("lets a manual rate win a tie on the same day", () => {
    const rows = [rate({ id: "mas" }), rate({ id: "manual", rateType: "MANUAL_RATE", isManual: true })];
    expect(latestRatePerCurrency(rows).map((r) => r.id)).toEqual(["manual"]);
  });
});
