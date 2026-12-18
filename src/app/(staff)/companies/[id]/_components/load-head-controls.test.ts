import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { loadHeadControls } from "./load-head-controls";

vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn() }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: vi.fn() }));

const ctx = { userId: "u1", roleId: "r1" } as unknown as Ctx;

beforeEach(() => {
  vi.mocked(hasPermission).mockReset();
  vi.mocked(listWorkspaceMembers).mockReset().mockResolvedValue([{ id: "u1", name: "ZZ UX TEST One" }] as never);
});

describe("loadHeadControls", () => {
  // Regression: the stage and owner controls used to show to everybody, and a person without companies:update got an error on pressing one.
  it("gives no menus and loads no members without the right to update companies", async () => {
    vi.mocked(hasPermission).mockResolvedValue(false);
    const controls = await loadHeadControls(ctx);
    expect(vi.mocked(hasPermission)).toHaveBeenCalledWith(ctx, "companies", "update");
    expect(controls).toEqual({ canUpdate: false, ownerOptions: [] });
    expect(vi.mocked(listWorkspaceMembers)).not.toHaveBeenCalled();
  });

  it("gives menus and the owner options with the right", async () => {
    vi.mocked(hasPermission).mockResolvedValue(true);
    const controls = await loadHeadControls(ctx);
    expect(controls.canUpdate).toBe(true);
    expect(controls.ownerOptions.length).toBeGreaterThan(1);
  });
});
