import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ listAgreements: vi.fn(), countAgreements: vi.fn(), readCompanyScope: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/agreements/list-agreements", () => ({ AGREEMENTS_PAGE_SIZE: 50, AGREEMENTS_SORT_LIMIT: 5000, listAgreements: mocks.listAgreements }));
vi.mock("@/server/agreements/count-agreements", () => ({ countAgreements: mocks.countAgreements }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: mocks.readCompanyScope }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [{ value: "c1", label: "Kopi Lane Holdings Pte Ltd" }] }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
  usePathname: () => "/money/agreements",
  useSearchParams: () => new URLSearchParams(),
}));
const { default: Page } = await import("./page");

describe("agreements list page", () => {
  const render = async (params: Record<string, string> = {}) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));

  beforeEach(() => {
    mocks.listAgreements.mockReset();
    mocks.countAgreements.mockReset().mockResolvedValue(0);
    mocks.readCompanyScope.mockReset();
  });

  it("follows the company picked in the header", async () => {
    mocks.readCompanyScope.mockResolvedValue("c1");
    mocks.listAgreements.mockResolvedValue([]);
    const html = await render();
    expect(mocks.listAgreements).toHaveBeenCalledWith(expect.anything(), { q: undefined, companyId: "c1", page: 1 });
    expect(html).toContain("Kopi Lane Holdings Pte Ltd");
    expect(html).toContain("/company-scope/clear?next=%2Fmoney%2Fagreements");
    expect(html).toContain("No agreements match Kopi Lane Holdings Pte Ltd");
    expect(html).toContain("Clear filter");
    expect(html).not.toContain("No service agreements yet");
  });

  it("lists every company when none is picked in the header", async () => {
    mocks.readCompanyScope.mockResolvedValue(undefined);
    mocks.listAgreements.mockResolvedValue([]);
    const html = await render();
    expect(mocks.listAgreements).toHaveBeenCalledWith(expect.anything(), { q: undefined, companyId: undefined, page: 1 });
    expect(html).toContain("No service agreements yet");
    expect(html).not.toContain("/company-scope/clear");
  });

  it("labels a cancelled agreement Terminated if it was live, and Cancelled draft if it never was", async () => {
    mocks.readCompanyScope.mockResolvedValue(undefined);
    const row = { companyId: "c1", companyName: "Kopi Lane Holdings Pte Ltd", title: "Engagement letter", agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12, renewalDate: null, itemCount: 1 };
    mocks.listAgreements.mockResolvedValue([
      { id: "a1", status: "CANCELLED", ...row, activatedAt: "2026-11-18T02:00:00.000Z" },
      { id: "a2", status: "CANCELLED", ...row, activatedAt: null },
    ]);
    const html = await render();
    expect(html).toContain("Terminated");
    expect(html).toContain("Cancelled draft");
  });

  it("passes the status and renewing filters to the list and keeps them in its links", async () => {
    mocks.readCompanyScope.mockResolvedValue(undefined);
    mocks.listAgreements.mockResolvedValue([]);
    const html = await render({ q: "kopi", status: "draft", renewing: "soon" });
    expect(mocks.listAgreements).toHaveBeenCalledWith(expect.anything(), { q: "kopi", companyId: undefined, status: "draft", renewing: true, page: 1 });
    expect(html).toContain("No agreements match “kopi”, Status: Draft and Renewing soon");
    expect(html).toContain("Clear search and filters");
    expect(html).toContain("/money/agreements?q=kopi&amp;status=draft&amp;renewing=soon&amp;");
    expect(html).toContain('href="/money/agreements?q=kopi&amp;renewing=soon"');
    expect(html).toContain('href="/money/agreements?q=kopi"');
    expect(html).toContain('href="/money/agreements"');
  });

  it("keeps the status filter when the header company is cleared", async () => {
    mocks.readCompanyScope.mockResolvedValue("c1");
    mocks.listAgreements.mockResolvedValue([]);
    const html = await render({ status: "draft" });
    expect(html).toContain("/company-scope/clear?next=%2Fmoney%2Fagreements%3Fstatus%3Ddraft");
  });

  it("pages a long list and keeps the filters and the column order in the page links", async () => {
    mocks.readCompanyScope.mockResolvedValue(undefined);
    mocks.countAgreements.mockResolvedValue(120);
    mocks.listAgreements.mockResolvedValue([]);
    const html = await render({ page: "2", status: "draft", sort: "title", dir: "desc" });
    expect(mocks.listAgreements).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ page: 2, sort: { key: "title", dir: "desc" } }));
    expect(html).toContain("51-100 of 120 agreements");
    expect(html).toContain("page 2 of 3");
    expect(html).toContain("status=draft&amp;sort=title&amp;dir=desc&amp;page=3");
  });
});
