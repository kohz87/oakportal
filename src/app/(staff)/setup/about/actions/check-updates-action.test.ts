import { beforeEach, describe, expect, it, vi } from "vitest";

const has = vi.fn();
const checkNow = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u", workspaceId: "w", roleId: "r", actor: "person", channel: "portal" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: (...a: unknown[]) => has(...a) }));
vi.mock("@/lib/version/get-update-checker", () => ({ getUpdateChecker: () => ({ checkNow }) }));

import { checkUpdatesAction } from "./check-updates-action";

describe("checkUpdatesAction", () => {
  beforeEach(() => {
    has.mockReset();
    checkNow.mockReset();
  });

  it("refuses without the permission, whatever the browser sent along", async () => {
    has.mockResolvedValue(false);
    const sendAnything = checkUpdatesAction as (...args: unknown[]) => ReturnType<typeof checkUpdatesAction>;
    const result = await sendAnything({ workspaceId: "other", canCheck: true }, new FormData());
    expect(result).toMatchObject({ ok: false });
    expect(has).toHaveBeenCalledWith(expect.objectContaining({ userId: "u", workspaceId: "w" }), "workspace", "update");
    expect(checkNow).not.toHaveBeenCalled();
  });

  it("checks for someone who holds the permission", async () => {
    has.mockResolvedValue(true);
    checkNow.mockResolvedValue({ check: { status: "up_to_date" }, fresh: true });
    expect(await checkUpdatesAction()).toEqual({ ok: true, check: { status: "up_to_date" }, fresh: true });
    expect(checkNow).toHaveBeenCalledTimes(1);
  });
});
