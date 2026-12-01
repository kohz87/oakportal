import { describe, expect, it } from "vitest";
import { billingClearHref } from "./billing-clear-href";
import { billingFilterItems } from "./billing-filter-items";

describe("billingFilterItems", () => {
  it("has no chips without filters", () => {
    expect(billingFilterItems({ tab: "open", q: "acme" })).toEqual([]);
  });
  it("names the family and the dates, and each chip keeps the tab and search", () => {
    const items = billingFilterItems({ tab: "overdue", q: "acme", family: "Tax", from: "2026-12-01", to: "2027-03-31" });
    expect(items.map((item) => item.label)).toEqual(["Service family: Tax", "Expected from 1 Dec 2026", "Expected to 31 Mar 2027"]);
    expect(items[0]!.href).toBe("/money/billing?tab=overdue&q=acme&from=2026-12-01&to=2027-03-31");
  });
  it("leaves the company to its own chip", () => {
    expect(billingFilterItems({ tab: "open", companyId: "c1" })).toEqual([]);
  });
  it("keeps the search for Clear filters", () => {
    expect(decodeURIComponent(billingClearHref({ tab: "upcoming", q: "x", family: "Tax" }, true))).toBe("/company-scope/clear?next=/money/billing?tab=upcoming&q=x");
  });
  it("clears everything but the tab", () => {
    expect(decodeURIComponent(billingClearHref({ tab: "upcoming", q: "x", family: "Tax" }))).toBe("/company-scope/clear?next=/money/billing?tab=upcoming");
  });
});
