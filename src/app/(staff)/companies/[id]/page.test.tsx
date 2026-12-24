import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./_components/load-company", () => ({ loadCompany: async () => ({ ok: true, ctx: {}, view: { sharePointFolder: null } }) }));
vi.mock("./_components/load-head-controls", () => ({ loadHeadControls: async () => ({ canUpdate: false, ownerOptions: [] }) }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("../../_shared/title-metadata", () => ({ titleMetadata: () => undefined }));
vi.mock("./_components/TabBody", () => ({ TabBody: () => null }));
vi.mock("./_components/CompanyHead", () => ({ CompanyHead: ({ search }: { search?: string }) => <i data-search={search} /> }));
import Page from "./page";

describe("the client page", () => {
  it("tells the head card apart by tab, page, show and more, so Score's strip starts anew with each", async () => {
    const html = async (search: Record<string, string>) => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve(search) }));
    const all = [await html({ tab: "tasks" }), await html({ tab: "billing" }), await html({ tab: "billing", page: "2" }), await html({ tab: "tasks", show: "all" }), await html({ tab: "billing", more: "1" })];
    expect(new Set(all).size).toBe(5);
    expect(all[0]).toBe(await html({ tab: "tasks" }));
  });
});
