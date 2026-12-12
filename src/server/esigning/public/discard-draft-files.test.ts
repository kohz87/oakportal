import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { discardDraftFiles } from "./discard-draft-files";

const world = vi.hoisted(() => ({ remove: vi.fn(), log: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    storedFile: {
      findMany: async () => [
        { id: "f1", storageKey: "made-up/one.png" },
        { id: "f2", storageKey: "made-up/two.png" },
      ],
      deleteMany: async () => ({ count: 1 }),
    },
  }),
}));
vi.mock("@/lib/storage/get-storage-provider", () => ({ getStorageProvider: () => ({ remove: world.remove }) }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: world.log }));

describe("discardDraftFiles", () => {
  it("goes on to the next picture when one cannot be removed, and logs its storage key", async () => {
    world.remove.mockRejectedValueOnce(new Error("disk busy")).mockResolvedValue(undefined);
    await discardDraftFiles({} as Ctx, ["f1", "f2"]);
    expect(world.remove.mock.calls).toEqual([["made-up/one.png"], ["made-up/two.png"]]);
    expect(world.log).toHaveBeenCalledTimes(1);
    expect(world.log.mock.calls[0]![0]).toContain("made-up/one.png");
  });
});
