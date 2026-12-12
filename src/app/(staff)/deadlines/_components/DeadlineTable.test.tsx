import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { toDeadlineTableRow, type DeadlineListRow } from "../_lib/to-table-row";
import { parseDeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineTable } from "./DeadlineTable";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/deadlines",
  useRouter: () => ({ push() {}, replace() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const SEARCH = parseDeadlineSearch({ view: "table" });
const SORT = { baseHref: "/deadlines?view=table", presorted: true };
const EMPTY = { title: "No deadlines yet", hint: "x", filtered: false, clearLabel: "Clear" };

describe("DeadlineTable action", () => {
  // One open deadline with the given flags, rendered as the table shows it.
  const renderRow = (overrides: Partial<DeadlineListRow>): string => {
    const row: DeadlineListRow = {
      id: "d1",
      companyName: "Kopi Lane",
      serviceName: "Secretarial",
      milestoneKey: "FILE",
      ruleName: "Annual return",
      ruleCode: null,
      periodKey: "FY2025-12-31",
      yearOfAssessment: null,
      dueDay: "2026-10-01",
      ownerName: null,
      filingResponsibility: null,
      status: "OPEN",
      timing: "PENDING",
      periodProvisional: false,
      filingStatusUnconfirmed: false,
      ...overrides,
    };
    return renderToStaticMarkup(<DeadlineTable rows={[toDeadlineTableRow(row, SEARCH)]} sort={SORT} empty={EMPTY} clearHref="/deadlines?view=table" />);
  };

  it("marks the card dl-table so long pills get the full row on phones", () => {
    expect(renderRow({})).toContain("card dl-table");
  });

  it("says to check the financial period for a provisional period, not to record a filing", () => {
    const html = renderRow({ periodProvisional: true });
    expect(html).toContain("Check the financial period");
    expect(html).not.toContain("Record filing");
  });

  it("says to record or waive when the filing status is unknown, not to record a filing", () => {
    const html = renderRow({ filingStatusUnconfirmed: true });
    expect(html).toContain("Record or waive");
    expect(html).not.toContain("Record filing");
  });

  it.each(["CLIENT", "EXTERNAL_PROVIDER"])("offers Confirm filed for a deadline whose filer is %s", (filingResponsibility) => {
    const html = renderRow({ filingResponsibility });
    expect(html).toMatch(/<a href="[^"]*deadline=d1"[^>]*>Confirm filed<\/a>/);
    expect(html).not.toContain(">Open<");
    expect(html).not.toContain("Record filing");
  });

  it("offers to record the filing for a clean open deadline", () => {
    expect(renderRow({})).toContain("Record filing");
  });
});
