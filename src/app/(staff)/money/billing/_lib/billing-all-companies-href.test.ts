import { describe, expect, it } from "vitest";
import { billingAllCompaniesHref } from "./billing-all-companies-href";

describe("billingAllCompaniesHref", () => {
  it("clears the top-bar company and keeps the other filters", () => {
    expect(billingAllCompaniesHref({ companyId: "", tab: "open", family: "Tax", page: "3" }, "c1")).toBe(
      "/company-scope/clear?next=" + encodeURIComponent("/money/billing?tab=open&family=Tax"),
    );
  });

  it("clears to the bare billing page when no other filter is set", () => {
    expect(billingAllCompaniesHref({ companyId: "" }, "c1")).toBe(
      "/company-scope/clear?next=" + encodeURIComponent("/money/billing"),
    );
  });

  it("does nothing without a top-bar company, without the choice, or when a company is picked", () => {
    expect(billingAllCompaniesHref({ companyId: "" }, undefined)).toBeNull();
    expect(billingAllCompaniesHref({ tab: "open" }, "c1")).toBeNull();
    expect(billingAllCompaniesHref({ companyId: "c2" }, "c1")).toBeNull();
  });
});
