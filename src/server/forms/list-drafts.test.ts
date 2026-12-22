import { describe, expect, it, vi } from "vitest";
import { listDrafts } from "./list-drafts";

const state = vi.hoisted(() => ({ orderBy: undefined as unknown }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
vi.mock("./load-form-or-throw", () => ({ loadFormOrThrow: async () => ({ id: "f1" }) }));
vi.mock("./load-company-names", () => ({ loadCompanyNames: async () => new Map() }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    formDraft: {
      findMany: async (args: { orderBy: unknown }) => {
        state.orderBy = args.orderBy;
        return [];
      },
    },
    formField: { findMany: async () => [] },
  }),
}));

describe("listDrafts order", () => {
  it("ends on the id, so drafts saved at the same moment keep their place between pages", async () => {
    await listDrafts({} as never, "f1");
    expect(state.orderBy).toEqual([{ lastSavedAt: "desc" }, { id: "asc" }]);
  });
});
