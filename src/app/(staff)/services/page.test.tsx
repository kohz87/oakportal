import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: vi.fn() }));
vi.mock("../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("../_shared/load-service-variant-options", () => ({ loadServiceVariantOptions: async () => [] }));
vi.mock("@/server/client-services/get-service-owner", () => ({ getServiceOwner: vi.fn() }));
vi.mock("@/server/client-services/get-services-roster", () => ({
  getServicesRoster: async () => ({ serviceRows: [], families: [], statusCounts: { active: 0, paused: 0, ended: 0 }, showBilling: false, totalCompanies: 0 }),
}));
const paged = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<{ ids: string[]; total: number }>>(async () => ({ ids: [], total: 0 })));
vi.mock("./_lib/page-sorted-service-ids", () => ({ pageSortedServiceIds: paged }));
vi.mock("./_components/AssignClientOwnerDialog", () => ({ AssignClientOwnerDialog: () => null }));
vi.mock("./_components/AssignServiceDialog", () => ({ AssignServiceDialog: () => null }));
vi.mock("./_components/ServiceDrawerBody", () => ({ ServiceDrawerBody: () => null }));
vi.mock("./_components/ServiceDrawerFrame", () => ({ ServiceDrawerFrame: () => null }));
vi.mock("./_components/ServicesFamilyChips", () => ({ ServicesFamilyChips: () => null }));
vi.mock("./_components/ServicesSwitches", () => ({ ServicesSwitches: () => null }));
vi.mock("./_components/ServicesTable", () => ({ ServicesTable: ({ clearHref }: { clearHref: string }) => <a href={clearHref}>clear</a> }));

import Page from "./page";

const render = async (query: Record<string, string>) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve(query) }));

describe("Services page", () => {
  it("keeps Clear inside the Archived view", async () => {
    expect(await render({ status: "archived" })).toContain('href="/services?status=archived"');
  });

  it("pages the services, not the companies, when no column is sorted", async () => {
    paged.mockClear();
    const html = await render({});
    expect(paged).toHaveBeenCalledTimes(1);
    expect(paged.mock.calls[0]![2]).toBeUndefined();
    expect(html).not.toContain("companies");
  });

  // The roster mock counts no company, so a pager fed the company count would fail here.
  it("gives the pager the number of services", async () => {
    paged.mockResolvedValueOnce({ ids: [], total: 450 });
    expect(await render({ page: "2" })).toContain("201-400 of 450 services");
  });

  it("marks the table card svc-table so long pills get the full row on phones", async () => {
    expect(await render({})).toContain('class="card svc-table"');
  });

  it("clears to the plain list from the other views", async () => {
    expect(await render({ status: "paused" })).toContain('href="/services"');
  });
});
