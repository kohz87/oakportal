import { describe, expect, it } from "vitest";
import { billingParams } from "./billing-href";
import { readBillingFilter } from "./read-billing-filter";

describe("billing filters in the URL", () => {
  it("round-trips tab, dates and family", () => {
    const filter = readBillingFilter({ tab: "overdue", from: "2026-01-01", to: "2026-03-31", family: "Accounting" });
    expect(billingParams(filter).toString()).toBe("tab=overdue&family=Accounting&from=2026-01-01&to=2026-03-31");
  });

  it("falls back to Open and drops bad dates", () => {
    const filter = readBillingFilter({ tab: "nope", from: "yesterday" });
    expect(filter).toMatchObject({ tab: "open", from: undefined });
  });
});
