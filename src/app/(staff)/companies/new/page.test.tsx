import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => "/companies/new", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1", workspaceId: "ws1" }) }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [{ id: "u1", name: "ZZ UX TEST Staff" }] }));
vi.mock("../actions/create-company-action", () => ({ createCompanyAction: vi.fn() }));

import Page from "./page";

it("starts with no year end chosen, and says that year-end deadlines wait for it", async () => {
  const html = renderToStaticMarkup(await Page());
  const select = /<select[^>]*name="fye"[^>]*>.*?<\/select>/s.exec(html)![0];
  expect(select).toMatch(/<option value="" selected="">Not set<\/option>/);
  expect(select.match(/selected=""/g)).toHaveLength(1);
  expect(html).toContain("Year-end deadlines wait until this is set.");
});
