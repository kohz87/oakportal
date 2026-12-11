import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BillingTable } from "./BillingTable";

vi.mock("./BillingRowCell", () => ({ BillingRowCell: () => null }));
vi.mock("./BillingRowActions", () => ({ BillingRowActions: () => null }));

// One table with a row per status given. Each row is a made-up line for Kopi Lane Pte. Ltd. (38000 SGD).
const html = (...statuses: OccurrenceDto["status"][]) =>
  renderToStaticMarkup(
    <BillingTable
      rows={statuses.map((status, index): OccurrenceDto => ({
        id: "r" + index, companyId: "c", companyName: "Kopi Lane Pte. Ltd.", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
        feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status, expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
        dateOverridden: false, dateOverrideReason: null, timingState: null, amountCents: 38000, currency: "SGD", quantity: null, isTiered: false,
        billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
      }))}
      emptyText="None"
      search={null}
      more={null}
    />,
  );

describe("BillingTable", () => {
  it("shows no tick boxes when no line is open", () => {
    for (const markup of [html("BILLED"), html("WAIVED", "CANCELLED")]) {
      expect(markup).not.toContain('data-l="Select"');
      expect(markup).not.toContain('aria-label="Select ');
      expect(markup).toContain("Timing");
    }
  });

  it("ticks only the open lines, leaving an empty cell for the others", () => {
    const markup = html("OPEN", "BILLED");
    expect(markup.match(/aria-label="Select /g)).toHaveLength(1);
    expect(markup).toMatch(/<td data-l="Select"[^>]*><\/td>/);
  });

  it("keeps the fee line whole, not cut to one line", () => {
    const markup = html("OPEN");
    expect(markup).not.toContain('class="clip"');
    expect(markup).toContain("<span>Monthly fee</span>");
  });
});
