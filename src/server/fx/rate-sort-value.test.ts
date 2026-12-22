import { describe, expect, it } from "vitest";
import type { ExchangeRateDto } from "./to-rate-dto";
import { rateSortValue } from "./rate-sort-value";

const rate = (over: Partial<ExchangeRateDto>): ExchangeRateDto => ({
  id: "r", sourceCurrency: "USD", targetCurrency: "SGD", rate: "1.30000000", inverseRate: "0.76923077", rateDayKey: "2026-09-01", rateType: "MAS_MONTHLY_RATE",
  sourceLabel: "MAS monthly", isManual: false, manualReason: null, ...over,
});

describe("rateSortValue", () => {
  it("sorts the numbers as numbers", () => {
    expect(rateSortValue(rate({ rate: "10.00000000" }), "rate")).toBe(10);
    expect(rateSortValue(rate({ inverseRate: null }), "inverseRate")).toBeNull();
    expect(rateSortValue(rate({}), "sourceCurrency")).toBe("USD");
  });

  // Regression: by its words Manual came before MAS daily in the Latest view, and after it in the All view.
  it("sorts the source in the order the database keeps", () => {
    const order = ["MAS daily", "MAS monthly", "Manual"].map((sourceLabel) => rateSortValue(rate({ sourceLabel }), "sourceLabel"));
    expect(order).toEqual([0, 1, 2]);
  });
});
