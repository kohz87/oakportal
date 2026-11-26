import { describe, expect, it } from "vitest";
import { readFeeLineForm } from "./read-fee-line-form";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readFeeLineForm", () => {
  const base = { description: " Annual return fee ", amount: "220.00", billingFrequency: "ANNUALLY", billingTiming: "PREPAID", displayOrder: "0" };

  it("trims text and reads the included box", () => {
    const input = readFeeLineForm(form({ ...base, isIncluded: "on" }));
    expect(input).toMatchObject({ description: "Annual return fee", amount: "220.00", currency: "SGD", isIncluded: true, tieredPricing: null });
    expect(readFeeLineForm(form(base)).isIncluded).toBe(false);
  });

  it("leaves the start date and filing trigger null when blank", () => {
    const input = readFeeLineForm(form({ ...base, billingStartDate: "", postpaidTrigger: "" }));
    expect(input.billingStartDate).toBeNull();
    expect(input.postpaidTrigger).toBeNull();
  });

  it("reads the tier table only when priced by quantity is ticked", () => {
    const tiers = { tiered: "on", tierMode: "VOLUME", unitLabel: "transaction", tier0UpTo: "100", tier0Flat: "50", tier0Unit: "0.5", tier1Flat: "80", tier1Unit: "0.3" };
    const input = readFeeLineForm(form({ ...base, billingTiming: "POSTPAID", ...tiers }));
    expect(input.tieredPricing).toEqual({
      mode: "VOLUME",
      unitLabel: "transaction",
      tiers: [
        { upTo: "100", flatAmount: "50", unitAmount: "0.5" },
        { upTo: null, flatAmount: "80", unitAmount: "0.3" },
      ],
    });
    expect(readFeeLineForm(form({ ...base, ...tiers, tiered: "" })).tieredPricing).toBeNull();
  });

  it("reads the display order as a number, defaulting to zero", () => {
    expect(readFeeLineForm(form({ ...base, displayOrder: "3" })).displayOrder).toBe(3);
    expect(readFeeLineForm(form({ ...base, displayOrder: "" })).displayOrder).toBe(0);
  });
});
