import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const perm = vi.hoisted(() => ({ canDelete: true, pairs: false, count: 1 }));
const row = vi.hoisted(() => vi.fn((p: { canMerge: boolean }) => (p ? null : null)));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => resource === "contacts" && action === "delete" && perm.canDelete }));
vi.mock("@/server/contacts/list-duplicate-pairs", () => ({
  listDuplicatePairs: async () => (perm.pairs ? Array.from({ length: perm.count }, (_, i) => ({ leftContactId: "a" + i, rightContactId: "b" + i })) : []),
}));
vi.mock("./_components/DuplicatePairRow", () => ({ DuplicatePairRow: (p: { canMerge: boolean }) => row(p) }));

describe("Review duplicates page", () => {
  it("has a Contacts breadcrumb link", async () => {
    const html = renderToStaticMarkup(await Page({}));
    expect(html).toMatch(/<span class="crumb"[^>]*><a href="\/contacts">Contacts<\/a><\/span>/);
  });

  it("passes whether the person may merge on to each pair", async () => {
    perm.pairs = true;
    for (const canDelete of [true, false]) {
      perm.canDelete = canDelete;
      row.mockClear();
      renderToStaticMarkup(await Page({}));
      expect(row.mock.calls[0][0].canMerge).toBe(canDelete);
    }
  });

  it("shows 50 pairs a page, with the pager, and the last page for a page past the end", async () => {
    perm.pairs = true;
    perm.count = 120;
    row.mockClear();
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ page: "2" }) }));
    expect(row).toHaveBeenCalledTimes(50);
    expect(row.mock.calls[0][0]).toMatchObject({ pair: { leftContactId: "a50" } });
    expect(html).toContain("51-100 of 120 possible duplicates");
    row.mockClear();
    renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ page: "99" }) }));
    expect(row).toHaveBeenCalledTimes(20);
    perm.count = 1;
  });
});
