import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ asked: undefined as undefined | { focusId?: string }, rights: [] as string[], items: 0, detail: {} as Record<string, unknown>, item: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => state.rights.includes(resource + ":" + action) }));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("@/server/intake/get-intake-item", () => ({ getIntakeItem: async () => state.item }));
vi.mock("@/server/vault/load-vault-status-counts", () => ({ loadVaultStatusCounts: async () => null }));
vi.mock("@/server/intake/list-intake-items", () => ({
  listIntakeItems: async (_ctx: unknown, input: { focusId?: string }) => {
    state.asked = input;
    // The real schema needs at least one character in focusId.
    if (input.focusId !== undefined && input.focusId.length < 1) throw new Error("focusId too short");
    return { counts: { ALL: state.items }, items: [], total: 0, page: 1, capped: false };
  },
}));
vi.mock("./_components/IntakeDetail", () => ({
  IntakeDetail: (props: Record<string, unknown>) => {
    state.detail = props;
    return "THE ITEM";
  },
}));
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

  it("offers the contact search only to a person who may read contacts", async () => {
    state.items = 1;
    for (const rights of [[], ["contacts:read"]]) {
      state.rights = rights;
      renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
      expect(state.detail.canSearchContacts).toBe(rights.length === 1);
    }
    state.items = 0;
  });

  it("shows the item a link names also when nothing is waiting, as for a response already reviewed", async () => {
    state.item = { id: "zzproposal1" };
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ item: "zzproposal1" }) }));
    state.item = null;
    expect(html).toContain("THE ITEM");
    expect(html).not.toContain("All caught up");
  });

  // What the class does is seen in Chrome: tests/intake-asked-browser.test.ts.
  it("marks the row of cards when a link names the item, and not otherwise", async () => {
    state.items = 60;
    state.item = { id: "zzproposal1" };
    const asked = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ item: "zzproposal1" }) }));
    const plain = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    state.items = 0;
    state.item = null;
    expect(asked).toContain('class="row intake-asked"');
    expect(plain).not.toContain("intake-asked");
  });
});
