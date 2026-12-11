import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageHead } from "@/components/ui";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { listBillingCoverage } from "@/server/billing/coverage/list-billing-coverage";
import { listBillingFamilies } from "@/server/billing/list/list-billing-families";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { listOutsideEngagement } from "@/server/billing/outside/list-outside-engagement";
import { findElement } from "../../../../../tests/helpers/find-element";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { BillingTable, type BillingTableProps } from "./_components/BillingTable";

const state = vi.hoisted(() => ({ can: false, scope: "c1" as string | null }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => state.scope }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => state.can }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("redirect:" + url);
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/billing/list/list-billing-occurrences", () => ({ listBillingOccurrences: vi.fn() }));
vi.mock("@/server/billing/list/list-billing-families", () => ({ listBillingFamilies: vi.fn() }));
vi.mock("@/server/billing/coverage/list-billing-coverage", () => ({ listBillingCoverage: vi.fn() }));
vi.mock("@/server/billing/outside/list-outside-engagement", () => ({ listOutsideEngagement: vi.fn() }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: vi.fn() }));

import Page from "./page";

// The page for one tab with lines in the given statuses (38000 SGD each). It is awaited and inspected, never rendered.
const open = (tab: string, statuses: OccurrenceDto["status"][], counts: Partial<Record<string, number>> = {}) => {
  const items = statuses.map((status, index): OccurrenceDto => ({
    id: "r" + index, companyId: "c", companyName: "Kopi Lane Pte. Ltd.", clientServiceId: "s", serviceName: "Books", familyName: "Accounting", feeLineId: "f",
    feeDescription: "Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status, expectedDate: "2026-10-19", calculatedDate: "2026-10-19",
    dateOverridden: false, dateOverrideReason: null, timingState: null, amountCents: 38000, currency: "SGD", quantity: null, isTiered: false,
    billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z",
  }));
  vi.mocked(listBillingOccurrences).mockResolvedValue({ items, counts: { open: 14, billed: 9, waived: 1, upcoming: 0, due: 0, overdue: 14, cancelled: 0, all: 24, ...counts } });
  vi.mocked(listBillingCoverage).mockResolvedValue({} as never);
  vi.mocked(listOutsideEngagement).mockResolvedValue([]);
  vi.mocked(loadCompanyChoices).mockResolvedValue(null);
  vi.mocked(listBillingFamilies).mockResolvedValue([]);
  state.can = true;
  state.scope = null;
  return Page({ searchParams: Promise.resolve({ tab }) });
};

describe("Billing page", () => {
  beforeEach(() => {
    state.can = false;
    state.scope = "c1";
  });

  it("clears the top-bar company when All companies is chosen", async () => {
    await expect(Page({ searchParams: Promise.resolve({ companyId: "", tab: "open" }) })).rejects.toThrow(
      "redirect:/company-scope/clear?next=" + encodeURIComponent("/money/billing?tab=open"),
    );
  });

  it("does not redirect when no company filter is sent", async () => {
    const outcome = await Page({ searchParams: Promise.resolve({ tab: "open" }) }).then(
      () => "resolved",
      (err: Error) => err.message,
    );
    expect(outcome).not.toMatch(/^redirect:/);
  });

  it("describes an empty Due tab, not a workspace with no billing", async () => {
    const props = findElement<BillingTableProps>(await open("due", []), BillingTable)!.props;
    expect(props.emptyText).toBe("Nothing due in the next 14 days");
    expect(props.emptyHint).not.toContain("Billing comes from the fee lines");
  });

  it("has no totals row or long-list note on the Waived tab", async () => {
    const tree = await open("waived", ["WAIVED"], { waived: 80 });
    const props = findElement<BillingTableProps>(tree, BillingTable)!.props;
    expect(props.totals).toBeUndefined();
    expect(props.totalsLabel).toBeUndefined();
    expect(findElement(tree, "p")).toBeNull();
  });

  it("has no totals row on the Cancelled tab", async () => {
    const tree = await open("cancelled", ["CANCELLED"]);
    expect(findElement<BillingTableProps>(tree, BillingTable)!.props.totals).toBeUndefined();
  });

  it("says on the All tab that waived lines are left out of the total", async () => {
    const props = findElement<BillingTableProps>(await open("all", ["OPEN", "WAIVED"], { all: 2 }), BillingTable)!.props;
    expect(props.totals).toEqual({ amountLabel: "S$380.00" });
    expect(props.totalsLabel).toBe("Total, without waived and cancelled");
  });

  it("names the page in plain words", async () => {
    const head = findElement<{ subtitle: string }>(await open("open", ["OPEN"]), PageHead)!.props;
    expect(head.subtitle).toBe("Fees to bill from active services and their fee lines");
  });
});
