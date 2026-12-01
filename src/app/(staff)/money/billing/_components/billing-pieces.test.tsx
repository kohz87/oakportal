import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { toBillingRowView } from "../_lib/to-billing-row-view";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BillingSelectAll } from "./BillingSelectAll";
import { OccurrenceSummary } from "./OccurrenceSummary";

const row = (id: string, status: OccurrenceDto["status"]): BillingRowView =>
  toBillingRowView({
    id, companyId: "c", companyName: "Kopi Lane Pte. Ltd.", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
    feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status, expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
    dateOverridden: false, dateOverrideReason: null, timingState: null, amountCents: 38000, currency: "SGD", quantity: null, isTiered: false,
    billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
  });

describe("BillingSelectAll", () => {
  it("counts only the open lines on the page", () => {
    const html = renderToStaticMarkup(<BillingSelectAll rows={[row("a", "OPEN"), row("b", "BILLED"), row("c", "CANCELLED"), row("d", "OPEN")]} />);
    expect(html).toContain("Tick all 2 open lines on this page");
  });
  it("shows nothing when no line on the page is open", () => {
    expect(renderToStaticMarkup(<BillingSelectAll rows={[row("b", "BILLED")]} />)).toBe("");
  });
});

describe("OccurrenceSummary", () => {
  it("names the fee line, period, expected date and amount", () => {
    const html = renderToStaticMarkup(<OccurrenceSummary row={row("a", "OPEN")} />);
    for (const text of ["Kopi Lane Pte. Ltd.", "Books", "Monthly fee", "Oct 2026", "19 Oct 2026", "S$380.00"]) expect(html).toContain(text);
  });
});
