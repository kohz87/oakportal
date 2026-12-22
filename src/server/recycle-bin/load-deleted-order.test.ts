import { expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const orders = vi.hoisted(() => [] as unknown[]);
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => new Proxy({}, { get: () => ({ findMany: async (args: { orderBy?: unknown }) => (args.orderBy && orders.push(args.orderBy), []) }) }),
}));

import { DELETED_LOADERS } from "./deleted-loaders";

// Records deleted in one press share a time: without the id as the last word their order could change between two pages of the bin.
it("every loader of deleted records orders by the deletion time, then the id", async () => {
  for (const [kind, load] of Object.entries(DELETED_LOADERS)) {
    orders.length = 0;
    await load({} as Ctx);
    expect(orders[0], kind).toEqual([{ deletedAt: "desc" }, { id: "desc" }]);
  }
});
