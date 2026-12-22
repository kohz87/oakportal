import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const state = vi.hoisted(() => ({ total: 0 }));
vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: async (_ctx: unknown, input: { limit: number }) => ({
    rows: Array.from({ length: Math.min(input.limit, state.total) }, (_, i) => ({ id: "d" + i, fileName: "zz-" + i + ".pdf", originalFileName: null, category: null, companyName: null, createdAt: new Date("2026-12-01T00:00:00Z") })),
    total: state.total,
  }),
}));
vi.mock("@/server/vault/find-vault-snippets", () => ({ findVaultSnippets: async () => new Map() }));
vi.mock("@/server/vault/has-indexed-vault-text", () => ({ hasIndexedVaultText: async () => true }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/documents/vault", useSearchParams: () => new URLSearchParams() }));

import { VaultSearchView } from "./VaultSearchView";

const render = async (total: number) => {
  state.total = total;
  return renderToStaticMarkup(await VaultSearchView({ ctx: {} as Ctx, params: { q: "lease" } as never }));
};

describe("VaultSearchView", () => {
  // Regression: a search stopped at 12 documents without saying there were more.
  it("says how many match when only the first are listed", async () => {
    expect(await render(30)).toContain("Showing 12 of 30 documents that match");
    expect(await render(12)).not.toContain("documents that match");
  });
});
