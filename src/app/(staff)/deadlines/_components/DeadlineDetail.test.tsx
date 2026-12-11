import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DeadlineDetail, type DeadlineDetailRow } from "./DeadlineDetail";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("./CloseDeadlineForm", () => ({ CloseDeadlineForm: ({ submitLabel }: { submitLabel?: string }) => <i>{submitLabel ?? "default-submit"}</i> }));
vi.mock("./DeadlineOwnerForm", () => ({ DeadlineOwnerForm: () => null }));
vi.mock("./DeadlineProof", () => ({ DeadlineProof: () => null }));
vi.mock("./DeadlineResponsibilityForm", () => ({ DeadlineResponsibilityForm: () => null }));
vi.mock("./ReopenDeadlineForm", () => ({ ReopenDeadlineForm: () => null }));
vi.mock("./WaiveDeadlineForm", () => ({ WaiveDeadlineForm: () => null }));
vi.mock("../../_shared/FoldPanel", () => ({ FoldPanel: ({ label, children }: { label: string; children?: React.ReactNode }) => <div><b>{label}</b>{children}</div> }));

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

describe("DeadlineDetail filing card", () => {
  it.each(["CLIENT", "EXTERNAL_PROVIDER"])("offers Confirm filed when the filer is %s", (filingResponsibility) => {
    const html = render({ filingResponsibility });
    expect(html).toContain("<b>Confirm filed</b>");
    expect(html).toContain("<i>Confirm filed</i>");
    expect(html).not.toContain("Mark as filed");
  });

  it.each([{ periodProvisional: true }, { filingStatusUnconfirmed: true }])("still offers Confirm filed for a client filer with %o", (flags) => {
    const html = render({ filingResponsibility: "CLIENT", ...flags });
    expect(html).toContain("<b>Confirm filed</b>");
    expect(html).toContain("<i>Confirm filed</i>");
    expect(html).not.toContain("Mark as filed");
  });

  it.each([
    ["CLIENT", "the client"],
    ["EXTERNAL_PROVIDER", "the outside firm"],
  ])("says who a %s filing is recorded as", (filingResponsibility, filer) => {
    expect(render({ filingResponsibility })).toContain("Add a note, a file, or both. It is recorded as filed by " + filer + ".");
  });

  it("keeps Record filing for a deadline our firm files", () => {
    const html = render({});
    expect(html).toContain("Record filing");
    expect(html).toContain("<b>Mark as filed</b>");
    expect(html).toContain("<i>default-submit</i>");
  });
});
