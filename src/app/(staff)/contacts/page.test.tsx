import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ canDelete: true }));
const row = vi.hoisted(() => vi.fn((p: { canMerge: boolean }) => (p ? null : null)));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) => resource === "contacts" && action === "delete" && state.canDelete,
}));
vi.mock("@/server/contacts/list-contacts", () => ({ listContacts: async () => [] }));
vi.mock("@/server/contacts/count-listed-contacts", () => ({ countListedContacts: async () => 0 }));
vi.mock("@/server/contacts/count-contacts", () => ({ countContacts: async () => 0 }));
vi.mock("@/server/contacts/list-duplicate-pairs", () => ({ listDuplicatePairs: async () => [{ leftContactId: "a", rightContactId: "b" }] }));
vi.mock("../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("./duplicates/_components/DuplicatePairRow", () => ({ DuplicatePairRow: (p: { canMerge: boolean }) => row(p) }));
vi.mock("./_components/ReviewDuplicatesButton", () => ({ ReviewDuplicatesButton: (p: { children: unknown }) => <div>{p.children as never}</div> }));
vi.mock("./_components/ContactsTable", () => ({ ContactsTable: () => null }));
vi.mock("./_components/ContactTypeChips", () => ({ ContactTypeChips: () => null }));

describe("Contacts page review duplicates dialog", () => {
  it("offers Merge only to someone who may delete contacts", async () => {
    for (const canDelete of [true, false]) {
      state.canDelete = canDelete;
      row.mockClear();
      renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
      expect(row.mock.calls[0][0].canMerge).toBe(canDelete);
    }
  });
});
