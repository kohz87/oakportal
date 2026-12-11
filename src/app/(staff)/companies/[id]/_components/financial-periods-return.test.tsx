import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FinancialPeriodsCard } from "./FinancialPeriodsCard";
import Page from "../page";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/server/companies/list-financial-periods", () => ({
  listFinancialPeriods: async () => ({ periods: [], missingFinancialYearEnd: false }),
}));
vi.mock("./SetPeriodButton", () => ({ SetPeriodButton: () => null }));
vi.mock("./RemovePeriodButton", () => ({ RemovePeriodButton: () => null }));
vi.mock("./ConfirmPeriodRowButton", () => ({ ConfirmPeriodRowButton: () => null }));
vi.mock("./load-company", () => ({
  loadCompany: async () => ({ ok: true, ctx: { userId: "u1" }, view: { sharePointFolder: null } }),
}));
vi.mock("./CompanyHead", () => ({ CompanyHead: () => null }));
vi.mock("./TabBody", () => ({ TabBody: () => null }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [] }));
vi.mock("../../_lib/build-owner-options", () => ({ buildOwnerOptions: () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("../../../_shared/title-metadata", () => ({ titleMetadata: () => () => ({}) }));

describe("financial periods card", () => {
  it("has the anchor that a provisional deadline's link jumps to", async () => {
    const html = renderToStaticMarkup((await FinancialPeriodsCard({ companyId: "c1", ctx: {} as never }))!);
    expect(html).toContain('id="financial-periods"');
  });
});

describe("company page back link", () => {
  async function render(back: string | undefined): Promise<string> {
    return renderToStaticMarkup(
      await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve({ tab: "services", back }) }),
    );
  }

  it("goes back to the deadlines list it was opened from", async () => {
    const html = await render("/deadlines?view=table&overdue=1");
    expect(html).toContain("Back to deadlines");
    expect(html).toContain('href="/deadlines?view=table&amp;overdue=1"');
  });

  it.each([
    ["another site", "https://evil.example"],
    ["a protocol-relative address", "//evil.example"],
    ["a page that is not the deadlines list", "/companies"],
    ["no back address", undefined],
  ])("shows no back link for %s", async (_label, back) => {
    expect(await render(back)).not.toContain("Back to deadlines");
  });
});
