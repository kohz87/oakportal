import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DeadlineDetail, type DeadlineDetailRow } from "./DeadlineDetail";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("./CloseDeadlineForm", () => ({ CloseDeadlineForm: () => null }));
vi.mock("./DeadlineOwnerForm", () => ({ DeadlineOwnerForm: () => null }));
vi.mock("./DeadlineProof", () => ({ DeadlineProof: () => null }));
vi.mock("./DeadlineResponsibilityForm", () => ({ DeadlineResponsibilityForm: () => null }));
vi.mock("./ReopenDeadlineForm", () => ({ ReopenDeadlineForm: () => null }));
vi.mock("./WaiveDeadlineForm", () => ({ WaiveDeadlineForm: () => null }));
vi.mock("../../_shared/FoldPanel", () => ({ FoldPanel: () => null }));

const BASE: Record<string, unknown> = {
  id: "d1",
  companyId: "c1",
  companyName: "Kopi Lane",
  status: "OPEN",
  timing: "OVERDUE",
  dueDay: "2026-10-01",
  ruleName: "Annual return",
  ruleCode: null,
  milestoneKey: "FILE",
  periodKey: "FY2025-12-31",
  yearOfAssessment: null,
  serviceName: "Secretarial",
  ownerName: null,
  filingResponsibility: null,
  filingProviderName: null,
  periodProvisional: false,
  filingStatusUnconfirmed: false,
  monitoringOwnerId: null,
};

function render(overrides: Record<string, unknown>) {
  const detail = { ...BASE, ...overrides } as unknown as DeadlineDetailRow;
  return renderToStaticMarkup(<DeadlineDetail detail={detail} owners={[]} backHref="/deadlines?view=table&overdue=1" />);
}

describe("DeadlineDetail next-action note", () => {
  it("explains an unconfirmed filing status and links to nothing on the periods", () => {
    const html = render({ filingStatusUnconfirmed: true });
    expect(html).toContain("Nobody has recorded whether this was filed");
    expect(html).not.toContain("financial-periods");
  });

  it("links a provisional period straight to the financial periods, with a way back to the list", () => {
    const html = render({ periodProvisional: true });
    expect(html).toContain('href="/companies/c1?tab=services&amp;back=%2Fdeadlines%3Fview%3Dtable%26overdue%3D1#financial-periods"');
  });

  it("says the client files a deadline the client files", () => {
    expect(render({ filingResponsibility: "CLIENT" })).toContain("The client files this deadline.");
  });

  it("shows no note for a clean open deadline", () => {
    const html = render({});
    expect(html).not.toContain("financial-periods");
    expect(html).not.toContain("Nobody has recorded");
    expect(html).not.toContain("files this deadline");
  });

  it("shows no note once the deadline is completed, even with both flags set", () => {
    const html = render({ status: "COMPLETED", periodProvisional: true, filingStatusUnconfirmed: true });
    expect(html).not.toContain("financial-periods");
    expect(html).not.toContain("Nobody has recorded");
  });
});
