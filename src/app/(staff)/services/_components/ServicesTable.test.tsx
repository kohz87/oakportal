import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { toServiceTableRow, type RosterServiceRow } from "../_lib/to-service-table-row";
import { ServicesTable } from "./ServicesTable";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/services",
  useSearchParams: () => new URLSearchParams(),
}));

describe("ServicesTable", () => {
  const rosterRow: RosterServiceRow = {
    id: "s1",
    companyId: "c1",
    companyName: "Kopi Lane Holdings Pte. Ltd.",
    familyName: "Corporate Secretarial",
    serviceName: "Corporate Secretarial Services",
    status: "ACTIVE",
    cadence: "ANNUALLY",
    customCadenceLabel: null,
    startDay: "2024-04-01",
    nextDeadlineDay: "2026-12-31",
    nextDeadlineRuleCode: "SG_AGM_DUE",
    nextDeadlineRuleName: "AGM due",
    warnings: ["No owner"],
    billing: null,
    billingSchedule: "SCHEDULED",
  };
  const row = toServiceTableRow(rosterRow, {}, "2026-11-27");

  it("links No owner to the Assign client owner dialog, not the service drawer, for a person who may assign", () => {
    const html = renderToStaticMarkup(
      <ServicesTable rows={[row]} search={null} showBilling={false} searchText="" filterLabels={[]} clearHref="/services" archived={false} archivedHref="/services?status=archived" canAssignOwner />,
    );
    expect(html).toContain('href="/services?service=s1&amp;assign=owner"');
    expect(html).toContain("Assign client owner");
  });

  it("shows No owner without the dialog link for a person who may not assign", () => {
    const html = renderToStaticMarkup(
      <ServicesTable rows={[row]} search={null} showBilling={false} searchText="" filterLabels={[]} clearHref="/services" archived={false} archivedHref="/services?status=archived" />,
    );
    expect(html).not.toContain("assign=owner");
    expect(html).not.toContain("Assign client owner");
  });
});
