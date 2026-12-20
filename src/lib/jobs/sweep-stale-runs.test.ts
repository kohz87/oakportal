import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  held: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({ db: { jobRun: { findMany: mocks.findMany, updateMany: mocks.updateMany } } }));
vi.mock("./is-advisory-lock-held", () => ({ isAdvisoryLockHeld: mocks.held }));

import { STALE_RUN_DETAIL, sweepStaleRuns } from "./sweep-stale-runs";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.updateMany.mockImplementation(async ({ where }: { where: { id: { in: string[] } } }) => ({ count: where.id.in.length }));
});

describe("sweepStaleRuns", () => {
  it("leaves a long run alone while its job lock is held, and fails the rows of a dead job", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "r1", name: "acra-sync" },
      { id: "r2", name: "zz-ux-test-dead" },
      { id: "r3", name: "zz-ux-test-dead" },
    ]);
    mocks.held.mockImplementation(async (name: string) => name === "job:acra-sync");

    const count = await sweepStaleRuns();

    expect(count).toBe(2);
    expect(mocks.updateMany).toHaveBeenCalledTimes(1);
    const call = mocks.updateMany.mock.calls[0]![0];
    expect(call.where.id.in).toEqual(["r2", "r3"]);
    expect(call.data.detail).toBe(STALE_RUN_DETAIL);
    expect(mocks.held).toHaveBeenCalledTimes(2);
  });

  it("writes nothing when every stale job is still alive", async () => {
    mocks.findMany.mockResolvedValue([{ id: "r1", name: "acra-sync" }]);
    mocks.held.mockResolvedValue(true);
    expect(await sweepStaleRuns()).toBe(0);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
