import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";

const state = vi.hoisted(() => ({
  row: null as null | { metadata: unknown },
  updates: [] as Array<{ where: unknown; data: { metadata: unknown } }>,
}));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    formDraft: {
      findFirst: async () => state.row,
      updateMany: async (args: { where: unknown; data: { metadata: unknown } }) => {
        state.updates.push(args);
        return { count: 1 };
      },
    },
  }),
}));

import { keepNameChecks } from "./keep-name-checks";
import { loadKeptNameChecks } from "./load-kept-name-checks";
import { readKeptNameChecks } from "./read-kept-name-checks";
import { NAME_CHECKS_RESULTS_KEY, NAME_CHECKS_SEEN_KEY } from "./kept-name-checks-keys";

const ctx = {} as Ctx;
const result: NameCheckResultValue = {
  name: "ZZUXTEST PTE LTD",
  available: true,
  assessment: "AVAILABLE",
  checkedAt: "2026-12-22T03:00:00.000Z",
  dataAsOf: null,
  records: [],
  reasonCodes: [],
  source: "server",
};

describe("readKeptNameChecks", () => {
  it("reads nothing from metadata that is not there or not the right shape", () => {
    expect(readKeptNameChecks(null)).toEqual({ seen: {}, results: {} });
    expect(readKeptNameChecks({ [NAME_CHECKS_SEEN_KEY]: ["a"], [NAME_CHECKS_RESULTS_KEY]: "x" })).toEqual({ seen: {}, results: {} });
  });

  it("keeps only text names in seen, and only object results", () => {
    const out = readKeptNameChecks({
      [NAME_CHECKS_SEEN_KEY]: { a: "ZZUXTEST", b: 5, c: null },
      [NAME_CHECKS_RESULTS_KEY]: { a: result, b: "no", c: [], d: {}, e: { name: "ZZUXTEST", reasonCodes: "x" } },
    });
    expect(out.seen).toEqual({ a: "ZZUXTEST" });
    expect(Object.keys(out.results)).toEqual(["a"]);
  });
});

describe("loadKeptNameChecks and keepNameChecks", () => {
  beforeEach(() => {
    state.updates.length = 0;
    state.row = null;
  });

  it("loads nothing when the draft is gone", async () => {
    expect(await loadKeptNameChecks(ctx, "draft-1")).toEqual({ seen: {}, results: {} });
  });

  it("loads what was kept on the draft", async () => {
    state.row = { metadata: { [NAME_CHECKS_SEEN_KEY]: { company_name: "ZZUXTEST PTE LTD" }, [NAME_CHECKS_RESULTS_KEY]: { company_name: result } } };
    const out = await loadKeptNameChecks(ctx, "draft-1");
    expect(out.seen).toEqual({ company_name: "ZZUXTEST PTE LTD" });
    expect(out.results.company_name).toEqual(result);
  });

  it("keeps the new checks and leaves every other key of the draft's metadata as it was", async () => {
    state.row = { metadata: { carryOnly: true, seenKeys: ["page_one"] } };
    await keepNameChecks(ctx, "draft-1", { seen: { company_name: "ZZUXTEST PTE LTD" }, results: { company_name: result } });
    expect(state.updates).toHaveLength(1);
    expect(state.updates[0]?.data.metadata).toEqual({
      carryOnly: true,
      seenKeys: ["page_one"],
      [NAME_CHECKS_SEEN_KEY]: { company_name: "ZZUXTEST PTE LTD" },
      [NAME_CHECKS_RESULTS_KEY]: { company_name: result },
    });
  });

  it("does nothing when the draft is gone", async () => {
    // False, so no caller holds a person on a mark that was not written.
    expect(await keepNameChecks(ctx, "draft-1", { seen: {}, results: {} })).toBe(false);
    expect(state.updates).toHaveLength(0);
  });
});
