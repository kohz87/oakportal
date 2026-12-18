import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { writeEsigningCcEmails } from "@/lib/workspace/write-esigning-cc-emails";
import { requirePermission } from "@/lib/permissions/require-permission";
import { setEsigningCcEmail } from "./set-esigning-cc-email";

// The list as stored; the writer's stand-in makes the new one from it, as the real writer does inside its transaction.
const world = vi.hoisted(() => ({ stored: [] as string[] }));
vi.mock("@/lib/workspace/write-esigning-cc-emails", () => ({
  writeEsigningCcEmails: vi.fn(async (_ctx: unknown, change: (current: string[]) => string[]) => (world.stored = change(world.stored))),
}));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("./require-person-actor", () => ({ requirePersonActor: vi.fn() }));

const ctx = { workspaceId: "ws-1" } as unknown as Ctx;
const ten = Array.from({ length: 10 }, (_, index) => `zz${index}@example.com`);

describe("setEsigningCcEmail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requirePermission).mockResolvedValue(undefined);
    world.stored = ["ops@example.com"];
  });

  it("adds to the list as it is stored now", async () => {
    expect(await setEsigningCcEmail(ctx, { email: "zz@example.com", always: true })).toEqual(["ops@example.com", "zz@example.com"]);
    expect(requirePermission).toHaveBeenCalledWith(ctx, "workspace", "update");
  });

  it("removes whatever the letter case", async () => {
    world.stored = ["Ops@Example.com", "pm@example.com"];
    expect(await setEsigningCcEmail(ctx, { email: "ops@example.com", always: false })).toEqual(["pm@example.com"]);
  });

  it("does not add the same address twice", async () => {
    expect(await setEsigningCcEmail(ctx, { email: "OPS@example.com", always: true })).toEqual(["ops@example.com"]);
  });

  it("refuses an eleventh address with the list's own message", async () => {
    world.stored = ten;
    await expect(setEsigningCcEmail(ctx, { email: "eleventh@example.com", always: true })).rejects.toThrow("Use at most 10 addresses.");
    expect(world.stored).toEqual(ten);
  });

  it("refuses someone who may not change workspace settings before the list is looked at, even a full one", async () => {
    world.stored = ten;
    vi.mocked(requirePermission).mockRejectedValue(new Error("No permission to change workspace settings."));
    await expect(setEsigningCcEmail(ctx, { email: "eleventh@example.com", always: true })).rejects.toThrow("No permission");
    expect(writeEsigningCcEmails).not.toHaveBeenCalled();
  });
});
