import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ asked: undefined as undefined | { focusId?: string } }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("@/server/intake/get-intake-item", () => ({ getIntakeItem: async () => null }));
vi.mock("@/server/intake/list-link-options", () => ({ listLinkOptions: async () => ({}) }));
vi.mock("@/server/vault/load-vault-status-counts", () => ({ loadVaultStatusCounts: async () => null }));
vi.mock("@/server/intake/list-intake-items", () => ({
  listIntakeItems: async (_ctx: unknown, input: { focusId?: string }) => {
    state.asked = input;
    // The real schema needs at least one character in focusId.
    if (input.focusId !== undefined && input.focusId.length < 1) throw new Error("focusId too short");
    return { counts: { ALL: 0 }, items: [], total: 0, page: 1, capped: false };
  },
}));
vi.mock("./_components/IntakeDetail", () => ({ IntakeDetail: () => null }));
vi.mock("./_components/IntakeList", () => ({ IntakeList: () => null }));
vi.mock("./_components/IntakeSourceChips", () => ({ IntakeSourceChips: () => null }));
vi.mock("../vault/_components/VaultRequestButton", () => ({ VaultRequestButton: () => null }));
vi.mock("./_components/VaultReviewLink", () => ({ VaultReviewLink: () => null }));

describe("intake inbox page", () => {
  it("opens the inbox with nothing selected for an empty ?item=", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ item: "" }) }));
    expect(html).toContain("All caught up");
    expect(state.asked?.focusId).toBeUndefined();
  });
});
