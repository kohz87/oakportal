import { describe, expect, it } from "vitest";
import { readFeeLineForm } from "./read-fee-line-form";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readFeeLineForm", () => {
  const base = { description: " Annual return fee ", amount: "220.00", billingFrequency: "ANNUALLY", billingTiming: "PREPAID" };

  it("trims text and reads the included box", () => {
    const input = readFeeLineForm(form({ ...base, isIncluded: "on" }));
    expect(input).toMatchObject({ description: "Annual return fee", amount: "220.00", isIncluded: true, tieredPricing: null });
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

  it("sends no currency, custom label or order: the form does not hold them, so an edit leaves them as they are", () => {
    const input = readFeeLineForm(form(base));
    for (const key of ["currency", "customFrequencyLabel", "displayOrder"]) expect(input).not.toHaveProperty(key);
  });

  it("asks to keep stored tiers the form could not show", () => {
    expect(readFeeLineForm(form({ ...base, tiersUnread: "on" })).tieredPricing).toBeUndefined();
    expect(readFeeLineForm(form(base)).tieredPricing).toBeNull();
  });
});
