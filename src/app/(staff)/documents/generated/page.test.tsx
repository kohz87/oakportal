import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ total: 120, asked: [] as Record<string, unknown>[] }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("@/server/generation/count-generated-documents", () => ({ countGeneratedDocuments: async () => ({ all: 120, DRAFT: 0, FINALIZED: 120, ARCHIVED: 0 }) }));
vi.mock("@/server/generation/count-listed-generated-documents", () => ({ countListedGeneratedDocuments: async () => state.total }));
vi.mock("@/server/generation/list-generated-documents", () => ({
  listGeneratedDocuments: async (_ctx: unknown, input: Record<string, unknown>) => {
    state.asked.push(input);
    return [];
  },
}));
vi.mock("./_components/GeneratedTable", () => ({ GeneratedTable: () => null }));
vi.mock("./_components/GeneratedStatusChips", () => ({ GeneratedStatusChips: () => null }));

const open = async (search: Record<string, string>) => {
  state.asked.length = 0;
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve(search) }));
};

describe("generated documents paging", () => {
  it("asks for 50 documents of the page in the address, in the sort in the address", async () => {
    const html = await open({ page: "2", sort: "title", dir: "desc", status: "FINALIZED" });
    expect(state.asked[0]).toMatchObject({ page: 2, limit: 50, status: "FINALIZED", sort: { key: "title", dir: "desc" } });
    expect(html).toContain("51-100 of 120 documents");
    expect(html).toContain("status=FINALIZED&amp;sort=title&amp;dir=desc&amp;page=3");
  });
  it("reads the last page for a page past the end", async () => {
    await open({ page: "99" });
    expect(state.asked[0]).toMatchObject({ page: 3 });
  });
  it("ignores a sort that is not a column", async () => {
    await open({ sort: "content" });
    expect(state.asked[0]?.sort).toBeUndefined();
  });
});
