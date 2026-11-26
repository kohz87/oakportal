import { describe, expect, it } from "vitest";
import { defaultFeeLines } from "./default-fee-lines";
import type { VariantFeeTemplate } from "./variant-snapshot-types";

const fixed: VariantFeeTemplate = {
  description: "Annual secretarial fee",
  defaultAmountCents: BigInt(220000),
  currency: "SGD",
  billingFrequency: "ANNUALLY",
  customFrequencyLabel: null,
  billingTiming: "PREPAID",
  postpaidTrigger: null,
  tieredPricing: null,
  displayOrder: 0,
};
const perEngagement: VariantFeeTemplate = { ...fixed, description: "Filing fee", defaultAmountCents: null, displayOrder: 1 };

describe("defaultFeeLines", () => {
  it("makes one line per template and company, starting on the billing date", () => {
    const lines = defaultFeeLines([fixed, perEngagement], ["c_kopi", "c_harbour"], "2026-12-01");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toMatchObject({ companyId: "c_kopi", description: "Annual secretarial fee", amountCents: 220000, billingStartDate: "2026-12-01" });
    expect(lines[1]).toMatchObject({ companyId: "c_kopi", description: "Filing fee", amountCents: 0 });
    expect(lines[3]).toMatchObject({ companyId: "c_harbour", description: "Filing fee" });
  });

  it("carries timing, trigger and tiers, and never marks a line included", () => {
    const tiers = { mode: "VOLUME" as const, unitLabel: "filing", tiers: [{ upTo: null, flatAmount: "0", unitAmount: "50" }] };
    const postpaid: VariantFeeTemplate = { ...fixed, billingTiming: "POSTPAID", postpaidTrigger: "ANNUAL_RETURN", tieredPricing: tiers, defaultAmountCents: null };
    const [line] = defaultFeeLines([postpaid], ["c_kopi"], "2026-12-01");
    expect(line).toMatchObject({ billingTiming: "POSTPAID", postpaidTrigger: "ANNUAL_RETURN", tieredPricing: tiers, isIncluded: false });
  });

  it("returns nothing when the variant has no fee templates", () => {
    expect(defaultFeeLines([], ["c_kopi"], "2026-12-01")).toEqual([]);
  });
});
