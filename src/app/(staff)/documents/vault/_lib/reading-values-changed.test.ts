import { describe, expect, it } from "vitest";
import { readingFormValues } from "./reading-form-values";
import { readingValuesChanged } from "./reading-values-changed";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readingValuesChanged", () => {
  const data = form({ vendorName: "Harbourline Logistics", loadedVendorName: "Harbourline Logistics", amount: "1,234.5", loadedAmount: "1234.50" });
  it("compares typed values with the loaded ones, amounts as cents", () => {
    expect(readingValuesChanged(readingFormValues(data, ""), readingFormValues(data, "loaded"))).toBe(false);
  });
  it("sees a changed vendor", () => {
    data.set("vendorName", "Kopi Lane Supplies");
    expect(readingValuesChanged(readingFormValues(data, ""), readingFormValues(data, "loaded"))).toBe(true);
  });
});
