import { describe, expect, it } from "vitest";
import { createManualRateSchema } from "./schemas";

const base = { sourceCurrency: "usd", rate: "1.2700", rateDate: "2026-11-20" };

function messages(input: object): Record<string, string[]> {
  const result = createManualRateSchema.safeParse(input);
  const out: Record<string, string[]> = {};
  for (const issue of result.error?.issues ?? []) (out[issue.path.join(".")] ??= []).push(issue.message);
  return out;
}

describe("createManualRateSchema", () => {
  it("accepts a three-letter currency and a positive rate", () => {
    expect(createManualRateSchema.safeParse(base).success).toBe(true);
  });
  it("gives a field message for letters in the rate instead of throwing", () => {
    expect(() => messages({ ...base, rate: "abc" })).not.toThrow();
    expect(messages({ ...base, rate: "abc" }).rate?.[0]).toMatch(/number/);
  });
  it("refuses a zero rate, and says so once", () => {
    expect(messages({ ...base, rate: "0" })).toEqual({ rate: ["The rate must be above zero."] });
    expect(messages({ ...base, rate: "0.00" }).rate).toEqual(["The rate must be above zero."]);
  });
  it("refuses a currency that is not three letters", () => {
    expect(messages({ ...base, sourceCurrency: "ZZ" }).sourceCurrency?.[0]).toMatch(/three-letter/);
    expect(messages({ ...base, sourceCurrency: "US1" }).sourceCurrency?.[0]).toMatch(/three-letter/);
  });
  it("says one clear thing per field for a blank or impossible date and a blank currency", () => {
    expect(messages({ ...base, rateDate: "" })).toEqual({ rateDate: ["Enter the rate date."] });
    expect(messages({ ...base, rateDate: "2027-02-32" })).toEqual({ rateDate: ["Enter a real date, like 15 Mar 2027."] });
    expect(messages({ ...base, rateDate: "2027-02-30" })).toEqual({ rateDate: ["Enter a real date, like 15 Mar 2027."] });
    expect(messages({ ...base, sourceCurrency: "" })).toEqual({ sourceCurrency: ["Choose a currency."] });
  });
  it("reports every wrong field at once", () => {
    expect(Object.keys(messages({ sourceCurrency: "Z", rate: "x", rateDate: "" })).sort()).toEqual(["rate", "rateDate", "sourceCurrency"]);
  });
});
