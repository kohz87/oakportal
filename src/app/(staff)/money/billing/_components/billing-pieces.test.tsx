import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { toBillingRowView } from "../_lib/to-billing-row-view";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BillingSelectAll } from "./BillingSelectAll";
import { OccurrenceSummary } from "./OccurrenceSummary";
import { OutsideEngagementCard } from "./OutsideEngagementCard";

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

describe("OutsideEngagementCard", () => {
  it.each([
    [1, 0, "1 document in the last 12 months.", "completed task"],
    [0, 3, "3 completed tasks in the last 12 months.", "document"],
  ])("lists only the counts that are not zero (%i documents, %i tasks)", (documents, tasks, text, absent) => {
    const html = renderToStaticMarkup(<OutsideEngagementCard rows={[{ companyId: "c", companyName: "Kopi Lane Pte. Ltd.", action: "Review", documents, tasks }]} />);
    expect(html).toContain(text);
    expect(html).not.toContain(absent);
  });
  it("joins both counts", () => {
    const html = renderToStaticMarkup(<OutsideEngagementCard rows={[{ companyId: "c", companyName: "Kopi Lane Pte. Ltd.", action: "Review", documents: 1, tasks: 2 }]} />);
    expect(html).toContain("1 document and 2 completed tasks in the last 12 months.");
  });
});
