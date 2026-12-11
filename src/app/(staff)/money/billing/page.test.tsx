import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => "c1" }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("redirect:" + url);
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/billing/list/list-billing-occurrences", () => ({ listBillingOccurrences: vi.fn() }));
vi.mock("@/server/billing/list/list-billing-families", () => ({ listBillingFamilies: vi.fn() }));
vi.mock("@/server/billing/coverage/list-billing-coverage", () => ({ listBillingCoverage: vi.fn() }));
vi.mock("@/server/billing/outside/list-outside-engagement", () => ({ listOutsideEngagement: vi.fn() }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: vi.fn() }));

import Page from "./page";

describe("Billing page", () => {
  it("clears the top-bar company when All companies is chosen", async () => {
    await expect(Page({ searchParams: Promise.resolve({ companyId: "", tab: "open" }) })).rejects.toThrow(
      "redirect:/company-scope/clear?next=" + encodeURIComponent("/money/billing?tab=open"),
    );
  });

  it("does not redirect when no company filter is sent", async () => {
    const outcome = await Page({ searchParams: Promise.resolve({ tab: "open" }) }).then(
      () => "resolved",
      (err: Error) => err.message,
    );
    expect(outcome).not.toMatch(/^redirect:/);
  });
});
