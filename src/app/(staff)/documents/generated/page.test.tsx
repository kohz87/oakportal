import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ total: 120, older: false, asked: [] as Record<string, unknown>[] }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("@/server/generation/list-generation-work", () => ({
  listGenerationWork: async (_ctx: unknown, input: Record<string, unknown>) => {
    state.asked.push(input);
    return { rows: [], total: state.total, hasOlderDrafts: state.older, page: Math.min(Number(input.page), 3), counts: { all: 120, DRAFT: 0, FINALIZED: 120, ARCHIVED: 0 } };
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
  it("shows the last page for a page past the end", async () => {
    expect(await open({ page: "99" })).toContain("101-120 of 120 documents");
  });
  it("says under the list that the person's oldest drafts are left out, only when they are", async () => {
    expect(await open({})).not.toContain("newest 200");
    state.older = true;
    expect(await open({})).toContain("Only your newest 200 unfinished drafts are in this list. Finish or discard one to see an older one.");
    state.older = false;
  });
  it("ignores a sort that is not a column", async () => {
    await open({ sort: "content" });
    expect(state.asked[0]?.sort).toBeUndefined();
  });
});
