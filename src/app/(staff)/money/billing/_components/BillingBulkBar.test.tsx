import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { billingBulkRows } from "../_lib/billing-bulk-rows";

vi.mock("../actions/mark-occurrences-billed-action", () => ({ markOccurrencesBilledAction: async () => null }));

const { BillingBulkBar } = await import("./BillingBulkBar");

const row = (id: string, status: OccurrenceDto["status"]): OccurrenceDto => ({
  id, companyId: "c", companyName: "Kopi Lane Pte. Ltd.", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
  feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status, expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
  dateOverridden: false, dateOverrideReason: null, timingState: null, amountCents: 10000, currency: "SGD", quantity: null, isTiered: false,
  billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
});

describe("BillingBulkBar", () => {
  it("posts exactly the lines it lists, even when the selection holds an id that is not on screen", () => {
    const listed = billingBulkRows([row("a", "OPEN"), row("b", "BILLED")], ["a", "b", "gone"]);
    const html = renderToStaticMarkup(<BillingBulkBar rows={listed} defaultBilledDate="2026-12-01" onDone={() => {}} onCancel={() => {}} />);
    expect([...html.matchAll(/<input type="hidden" name="ids" value="([^"]+)"/g)].map((m) => m[1])).toEqual(["a"]);
    expect(html).toContain("Mark 1 as billed");
    expect(html).toContain("S$100.00");
  });
});
