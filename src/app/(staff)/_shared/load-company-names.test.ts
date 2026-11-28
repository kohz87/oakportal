import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";

const listCompanyOptions = vi.fn();
vi.mock("@/server/companies/list-company-options", () => ({ listCompanyOptions }));

const { loadCompanyNames } = await import("./load-company-names");
const ctx = {} as Ctx;

// Like the real service: only the first 200 ids are looked up, and a company comes back by id.
beforeEach(() => {
  listCompanyOptions.mockReset();
  listCompanyOptions.mockImplementation(async (_ctx: Ctx, input: { includeIds: string[] }) =>
    input.includeIds.slice(0, 200).map((id) => ({ value: id, label: "Name of " + id })),
  );
});

describe("loadCompanyNames", () => {
  it("names every company even past 200 ids", async () => {
    const ids = Array.from({ length: 450 }, (_, i) => "c" + i);
    const names = await loadCompanyNames(ctx, ids);
    expect(names.size).toBe(450);
    expect(names.get("c449")).toBe("Name of c449");
    for (const call of listCompanyOptions.mock.calls) expect(call[1].includeIds.length).toBeLessThanOrEqual(200);
  });
  it("skips duplicates and does no lookup for no ids", async () => {
    expect((await loadCompanyNames(ctx, [])).size).toBe(0);
    expect(listCompanyOptions).not.toHaveBeenCalled();
    expect((await loadCompanyNames(ctx, ["a", "a", ""])).size).toBe(1);
  });
  it("gives an empty map without companies:read", async () => {
    listCompanyOptions.mockRejectedValue(new PermissionError());
    expect((await loadCompanyNames(ctx, ["a"])).size).toBe(0);
  });
});
