import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const state = vi.hoisted(() => ({ rows: 0, orderBy: [] as unknown[] }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
vi.mock("./to-mapping-dto", () => ({ toMappingDto: (row: unknown) => row }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ chartOfAccountsMapping: { findMany: async ({ take, orderBy }: { take: number; orderBy: unknown[] }) => (state.orderBy = orderBy, Array.from({ length: Math.min(take, state.rows) }, (_, id) => ({ id }))) } }) }));

import { listMappings, MAPPINGS_LIST_LIMIT } from "./list-mappings";

describe("listMappings", () => {
  // Regression: exactly as many mappings as the limit read as a cut list.
  it("says the list was cut exactly when mappings were left out", async () => {
    const count = fc.oneof(fc.constantFrom(MAPPINGS_LIST_LIMIT - 1, MAPPINGS_LIST_LIMIT, MAPPINGS_LIST_LIMIT + 1), fc.integer({ min: 0, max: MAPPINGS_LIST_LIMIT * 2 }));
    await fc.assert(
      fc.asyncProperty(count, async (rows) => {
        state.rows = rows;
        const listed = await listMappings({} as Ctx);
        expect(listed.cut).toBe(rows > MAPPINGS_LIST_LIMIT);
        expect(listed.mappings).toHaveLength(Math.min(rows, MAPPINGS_LIST_LIMIT));
      }),
      { numRuns: 30 },
    );
  });

  it("ends its order on the id, so mappings made at the same moment never repeat or go missing between pages", async () => {
    await listMappings({} as Ctx);
    expect(state.orderBy.at(-1)).toEqual({ id: "asc" });
  });
});
