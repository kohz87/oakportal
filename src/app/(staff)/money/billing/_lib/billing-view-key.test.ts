import { describe, expect, it } from "vitest";
import { billingViewKey } from "./billing-view-key";

describe("billingViewKey", () => {
  it("changes with the page, the sort and the filters", () => {
    const base = billingViewKey("/money/billing?tab=open", undefined, 1);
    expect(billingViewKey("/money/billing?tab=open", undefined, 2)).not.toBe(base);
    expect(billingViewKey("/money/billing?tab=open", { key: "companyName", dir: "asc" }, 1)).not.toBe(base);
    expect(billingViewKey("/money/billing?tab=open", { key: "companyName", dir: "asc" }, 1)).not.toBe(billingViewKey("/money/billing?tab=open", { key: "companyName", dir: "desc" }, 1));
    expect(billingViewKey("/money/billing?tab=billed", undefined, 1)).not.toBe(base);
  });
  it("is the same for the same view", () => {
    expect(billingViewKey("/x", { key: "a", dir: "asc" }, 3)).toBe(billingViewKey("/x", { key: "a", dir: "asc" }, 3));
  });
});
