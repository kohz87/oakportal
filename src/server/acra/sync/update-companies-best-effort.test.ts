import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { AcraLockLostError } from "./acra-lock-lost-error";

const mocks = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock("./update-companies-from-acra", () => ({ updateCompaniesFromAcra: mocks.update }));

import { updateCompaniesBestEffort } from "./update-companies-best-effort";

const ctx = { workspaceId: "w1" } as unknown as Ctx;

describe("updateCompaniesBestEffort", () => {
  beforeEach(() => {
    mocks.update.mockReset();
  });

  it("returns how many companies changed", async () => {
    mocks.update.mockResolvedValue(4);
    expect(await updateCompaniesBestEffort(ctx, async () => undefined, null)).toBe(4);
  });
  // Regression: a failed update read as 0, so the ACRA page would have said "0 companies updated" after a failure.
  it("returns null, not 0, when the update failed", async () => {
    mocks.update.mockRejectedValue(new Error("boom"));
    expect(await updateCompaniesBestEffort(ctx, async () => undefined, null)).toBeNull();
  });
  it("lets a lost lock stop the run", async () => {
    mocks.update.mockRejectedValue(new AcraLockLostError());
    await expect(updateCompaniesBestEffort(ctx, async () => undefined, null)).rejects.toBeInstanceOf(AcraLockLostError);
  });
});
