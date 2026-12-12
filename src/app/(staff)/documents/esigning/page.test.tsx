import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const seen = vi.hoisted(() => ({ newHref: "" }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/documents/esigning", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1", userId: "u1" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/esigning/list-envelopes", () => ({
  listEnvelopes: async () => ({ rows: [], counts: {}, total: 0, pageSize: 25 }),
}));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../../companies/_lib/load-if-permitted", () => ({ loadIfPermitted: async () => null }));
vi.mock("./_components/SharePointFilingCard", () => ({ SharePointFilingCard: () => null }));
vi.mock("./_components/EsigningCards", () => ({ EsigningCards: () => null }));
vi.mock("./_components/EsigningQueueTable", () => ({ EsigningQueueTable: () => null }));
vi.mock("./_components/EsigningTabs", () => ({ EsigningTabs: () => null }));
vi.mock("./_components/EsigningMoreMenu", () => ({ EsigningMoreMenu: () => null }));
vi.mock("./_components/EsigningViewToggle", () => ({ EsigningViewToggle: () => null }));
vi.mock("./_components/EsigningDropStrip", () => ({
  EsigningDropStrip: ({ newHref }: { newHref: string }) => {
    seen.newHref = newHref;
    return null;
  },
}));

describe("the e-signing list's ways into the wizard", () => {
  it("bring Cancel back to the same view of the list", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: "loan" }) }));
    const href = "/documents/esigning/new?back=%2Fdocuments%2Fesigning%3Fq%3Dloan";
    expect(html).toContain('href="' + href + '"');
    expect(seen.newHref).toBe(href);
  });
});
