import { describe, expect, it } from "vitest";
import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";
import { defaultFeeText } from "./default-fee-text";

const line = (defaultAmount: string | null): FeeTemplateRow => ({
  id: "t",
  variantId: "v",
  description: "Annual fee",
  defaultAmount,
  currency: "SGD",
  billingFrequency: "ANNUALLY",
  customFrequencyLabel: null,
  billingTiming: "PREPAID",
  postpaidTrigger: null,
  tieredPricing: null,
  displayOrder: 0,
});

describe("defaultFeeText", () => {
  it("formats the first line that has an amount", () => {
    expect(defaultFeeText([line(null), line("1200.00")])).toBe("S$1,200.00");
  });
  it("says so when there is no amount", () => {
    expect(defaultFeeText([])).toBe("No default fee");
    expect(defaultFeeText([line(null)])).toBe("No default fee");
  });
});
