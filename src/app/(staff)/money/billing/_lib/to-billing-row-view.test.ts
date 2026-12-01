import { describe, expect, it } from "vitest";
import { occurrenceStatusLabel } from "@/server/billing/timing/occurrence-status-label";
import { toBillingRowView } from "./to-billing-row-view";
import type { OccurrenceDto } from "@/server/billing/billing-types";

const base: OccurrenceDto = {
  id: "o", companyId: "c", companyName: "Kopi Lane", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
  feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status: "OPEN", expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
  dateOverridden: false, dateOverrideReason: null, timingState: "OVERDUE", amountCents: 12900, currency: "SGD", quantity: null, isTiered: false,
  billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("period wording", () => {
  it("shows the period in words, not as a stored key", () => {
    expect(toBillingRowView(base).periodLabel).toBe("Oct 2026");
    expect(toBillingRowView({ ...base, billingPeriodKey: "YA2026" }).periodLabel).toBe("Year of assessment 2026");
  });
});

describe("status wording across screens and the CSV", () => {
  it("gives the screen row and the CSV the same status for every kind of row", () => {
    const rows: OccurrenceDto[] = [
      base,
      { ...base, timingState: "UPCOMING" },
      { ...base, timingState: "DUE" },
      { ...base, status: "CANCELLED", timingState: null },
      { ...base, status: "WAIVED", timingState: null },
      { ...base, status: "BILLED", timingState: null },
    ];
    for (const row of rows) expect(toBillingRowView(row).statusLabel).toBe(occurrenceStatusLabel(row));
    expect(toBillingRowView(base).statusLabel).toBe("Overdue");
    expect(toBillingRowView(rows[3]!).statusLabel).toBe("Cancelled");
  });
});
