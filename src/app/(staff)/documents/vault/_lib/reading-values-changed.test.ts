import { describe, expect, it } from "vitest";
import { readingFormValues } from "./reading-form-values";
import { readingValuesChanged } from "./reading-values-changed";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readingValuesChanged", () => {
  // Each test builds its own form, so a change in one never reaches another.
  const loaded = () => form({ vendorName: "Harbourline Logistics", loadedVendorName: "Harbourline Logistics", amount: "1,234.5", loadedAmount: "1234.50" });
  it("compares typed values with the loaded ones, amounts as cents", () => {
    const data = loaded();
    expect(readingValuesChanged(readingFormValues(data, ""), readingFormValues(data, "loaded"))).toBe(false);
  });
  it("sees a changed vendor", () => {
    const data = loaded();
    data.set("vendorName", "Kopi Lane Supplies");
    expect(readingValuesChanged(readingFormValues(data, ""), readingFormValues(data, "loaded"))).toBe(true);
  });
});
