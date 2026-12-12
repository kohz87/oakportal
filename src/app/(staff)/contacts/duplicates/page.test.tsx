import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const perm = vi.hoisted(() => ({ canDelete: true, pairs: false }));
const row = vi.hoisted(() => vi.fn((p: { canMerge: boolean }) => (p ? null : null)));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => resource === "contacts" && action === "delete" && perm.canDelete }));
vi.mock("@/server/contacts/list-duplicate-pairs", () => ({
  listDuplicatePairs: async () => (perm.pairs ? [{ leftContactId: "a", rightContactId: "b" }] : []),
}));
vi.mock("./_components/DuplicatePairRow", () => ({ DuplicatePairRow: (p: { canMerge: boolean }) => row(p) }));

describe("Review duplicates page", () => {
  it("has a Contacts breadcrumb link", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toMatch(/<span class="crumb"[^>]*><a href="\/contacts">Contacts<\/a><\/span>/);
  });

  it("passes whether the person may merge on to each pair", async () => {
    perm.pairs = true;
    for (const canDelete of [true, false]) {
      perm.canDelete = canDelete;
      row.mockClear();
      renderToStaticMarkup(await Page());
      expect(row.mock.calls[0][0].canMerge).toBe(canDelete);
    }
  });
});
