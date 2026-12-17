import { describe, expect, it, vi } from "vitest";
import { loadSignerSourcesAction } from "./load-signer-sources-action";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("@/server/companies/get-company", () => ({
  getCompany: async () => ({ officers: [{ id: "o1", name: "ZZ UX TEST Ann", role: "DIRECTOR", address: null, contactId: null }] }),
}));
// A second person was added after the company was read.
vi.mock("@/server/esigning/list-officer-groups", () => ({ listOfficerGroups: async () => [["o1"], ["added-since"]] }));

describe("loadSignerSourcesAction", () => {
  it("still lists the people when someone was added between the two reads", async () => {
    const result = await loadSignerSourcesAction({ companyId: "c1", query: "" });
    expect(result).toMatchObject({ ok: true, officers: [{ name: "ZZ UX TEST Ann" }] });
    expect(result.ok && result.officers).toHaveLength(1);
  });
});
