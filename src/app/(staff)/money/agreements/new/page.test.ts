import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Page from "./page";

const world = vi.hoisted(() => ({ mayStart: false }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u", workspaceId: "w" }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/agreements/may-start-agreement", () => ({ mayStartAgreement: async () => world.mayStart }));
vi.mock("../../../_shared/read-company-scope", () => ({ readCompanyScope: async () => null }));
vi.mock("../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

it.each([[false, "You cannot start agreements"], [true, "You cannot see companies"]])("a refusal still shows the way back to the documents that wait (may start: %s)", async (mayStart, title) => {
  world.mayStart = mayStart;
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ back: "/documents/generate?draft=zzdraft1" }) }));
  expect(html).toContain(title);
  expect(html).toContain("/documents/generate?draft=zzdraft1");
});
