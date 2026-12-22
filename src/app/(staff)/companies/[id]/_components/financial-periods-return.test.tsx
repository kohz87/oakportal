import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FinancialPeriodsCard } from "./FinancialPeriodsCard";
import Page from "../page";

const load = vi.hoisted(() => ({ ok: true }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/server/companies/list-financial-periods", () => ({
  listFinancialPeriods: async () => ({ periods: [], missingFinancialYearEnd: false }),
}));
vi.mock("./SetPeriodButton", () => ({ SetPeriodButton: () => null }));
vi.mock("./RemovePeriodButton", () => ({ RemovePeriodButton: () => null }));
vi.mock("./ConfirmPeriodRowButton", () => ({ ConfirmPeriodRowButton: () => null }));
vi.mock("./load-company", () => ({
  loadCompany: async () => (load.ok ? { ok: true, ctx: { userId: "u1" }, view: { sharePointFolder: null } } : { ok: false, message: "ZZ UX TEST no access" }),
}));
vi.mock("./CompanyHead", () => ({ CompanyHead: () => null }));
vi.mock("./TabBody", () => ({ TabBody: () => null }));
vi.mock("./load-head-controls", () => ({ loadHeadControls: async () => ({ canUpdate: false, ownerOptions: [] }) }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("../../../_shared/title-metadata", () => ({ titleMetadata: () => () => ({}) }));

describe("financial periods card", () => {
  it("has the anchor that a provisional deadline's link jumps to", async () => {
    const html = renderToStaticMarkup((await FinancialPeriodsCard({ companyId: "c1", ctx: {} as never }))!);
    expect(html).toContain('id="financial-periods"');
  });
});

describe("company page Back button", () => {
  it("is there when the client cannot be opened too", async () => {
    load.ok = false;
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve({}) }));
    expect(html).toMatch(/<a [^>]*href="\/companies"[^>]*>.*Back<\/a>/);
    load.ok = true;
  });
});
