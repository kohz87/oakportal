import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { listCompanyBilling } from "@/server/billing/list/list-company-billing";
import { BillingTab } from "./BillingTab";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/companies/c1", useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/billing/list/list-company-billing", () => ({ listCompanyBilling: vi.fn() }));
vi.mock("@/server/billing/fee-lines/list-company-fee-lines", () => ({ listCompanyFeeLines: async () => [] }));
vi.mock("@/app/(staff)/money/billing/_components/QuantityDialog", () => ({ QuantityDialog: () => null }));
vi.mock("./fee-lines/FeeLineList", () => ({ FeeLineList: () => null }));
vi.mock("./fee-lines/BillingDispositionControl", () => ({ BillingDispositionControl: () => null }));
vi.mock("./AgreementsCard", () => ({ AgreementsCard: () => null }));

const base: OccurrenceDto = {
  id: "o", companyId: "c", companyName: "Kopi Lane", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
  feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status: "OPEN", expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
  dateOverridden: false, dateOverrideReason: null, timingState: "OVERDUE", amountCents: 12900, currency: "SGD", quantity: null, isTiered: false,
  billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
};
const open: OccurrenceDto = { ...base, id: "o1" };
const waived: OccurrenceDto = { ...base, id: "o2", status: "WAIVED", timingState: null, waiverReason: "Client asked" };
const cancelled: OccurrenceDto = { ...base, id: "o3", status: "CANCELLED", timingState: null };

function listing(items: OccurrenceDto[]) {
  vi.mocked(listCompanyBilling).mockResolvedValue({ items, counts: { all: items.length } } as never);
}

describe("BillingTab totals label", () => {
  beforeEach(() => vi.mocked(listCompanyBilling).mockReset());

  it("says the total leaves out waived and cancelled lines when the table has a waived line", async () => {
    listing([open, waived]);
    const markup = renderToStaticMarkup(await BillingTab({ companyId: "c1" }));
    expect(markup).toContain("Total, without waived and cancelled");
  });

  it("says only Total when every line is open", async () => {
    listing([open]);
    const markup = renderToStaticMarkup(await BillingTab({ companyId: "c1" }));
    expect(markup).toContain(">Total<");
    expect(markup).not.toContain("without waived");
  });

  it("says the total leaves out waived and cancelled lines when the table has a cancelled line", async () => {
    listing([open, cancelled]);
    const markup = renderToStaticMarkup(await BillingTab({ companyId: "c1" }));
    expect(markup).toContain("without waived and cancelled");
  });
});

describe("BillingTab wording", () => {
  beforeEach(() => vi.mocked(listCompanyBilling).mockReset());

  it("names the card for billing lines, not occurrences", async () => {
    listing([open]);
    const markup = renderToStaticMarkup(await BillingTab({ companyId: "c1" }));
    expect(markup).toContain("Billing lines for this company");
    expect(markup).not.toContain("Occurrences");
  });

  it("explains the empty card in plain words when there are no lines", async () => {
    listing([]);
    const markup = renderToStaticMarkup(await BillingTab({ companyId: "c1" }));
    expect(markup).toContain("Fee lines on this company&#x27;s services make billing lines.");
    expect(markup).not.toContain("occurrences");
  });
});
