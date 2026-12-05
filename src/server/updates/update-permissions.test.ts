import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const has = vi.fn();
const checkNow = vi.fn();
const refresh = vi.fn();
const peek = vi.fn();
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: (...a: unknown[]) => has(...a) }));
vi.mock("@/lib/version/get-update-checker", () => ({ getUpdateChecker: () => ({ checkNow, refreshIfStale: refresh, peek }) }));

import { updateNotices } from "@/server/shell/update-notices";
import { checkUpdatesNow } from "./check-updates-now";
import { getUpdateStatus } from "./get-update-status";

const person = { userId: "u", workspaceId: "w", roleId: "r", actor: "person", channel: "portal" } as Ctx;
const latest = { version: "0.3.0", tag: "v0.3.0", url: "https://x" };
const available = { status: "update_available", current: { version: "0.2.0" }, latest };

beforeEach(() => {
  has.mockReset();
  checkNow.mockReset();
  refresh.mockReset();
  peek.mockReset();
});

describe("Check now", () => {
  it("is refused without the Workspace settings permission, and nothing is fetched", async () => {
    has.mockResolvedValue(false);
    await expect(checkUpdatesNow(person)).rejects.toThrow(/permission/);
    expect(has).toHaveBeenCalledWith(person, "workspace", "update");
    expect(checkNow).not.toHaveBeenCalled();
  });

  it("is refused for an agent even with the permission", async () => {
    has.mockResolvedValue(true);
    await expect(checkUpdatesNow({ ...person, actor: "agent" } as Ctx)).rejects.toThrow();
    expect(checkNow).not.toHaveBeenCalled();
  });

  it("runs the check for someone who holds the permission", async () => {
    has.mockResolvedValue(true);
    checkNow.mockResolvedValue({ check: available, fresh: true });
    expect(await checkUpdatesNow(person)).toEqual({ check: available, fresh: true });
  });
});

describe("the About page's status", () => {
  it("lets everyone read the saved answer, says whether they may check, and starts no check for those who may not", async () => {
    has.mockResolvedValue(false);
    peek.mockReturnValue(available);
    expect(await getUpdateStatus(person)).toMatchObject({ check: available, canCheck: false });
    expect(refresh).not.toHaveBeenCalled();
    expect(checkNow).not.toHaveBeenCalled();
  });

  it("starts a background check when due for someone who may check", async () => {
    has.mockResolvedValue(true);
    peek.mockReturnValue(null);
    expect(await getUpdateStatus(person)).toMatchObject({ check: null, canCheck: true });
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe("the bell notice", () => {
  it("shows one line, linking to About, when an update is available", async () => {
    has.mockResolvedValue(true);
    peek.mockReturnValue(available);
    expect(await updateNotices(person)).toEqual([{ id: "update-0.3.0", title: "Oakportal 0.3.0 is available", detail: "See what's new and how to update", href: "/setup/about" }]);
    expect(refresh).toHaveBeenCalled();
  });

  it("shows nothing without the permission, and does not even start a check", async () => {
    has.mockResolvedValue(false);
    peek.mockReturnValue(available);
    expect(await updateNotices(person)).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("still shows it when the latest attempt failed but the kept latest is newer than this build", async () => {
    has.mockResolvedValue(true);
    peek.mockReturnValue({ status: "unavailable", current: { version: "0.2.0" }, latest });
    expect(await updateNotices(person)).toHaveLength(1);
  });

  it("shows nothing when the kept latest is not newer, or nothing is known, or the build has no release number", async () => {
    has.mockResolvedValue(true);
    const cases = [
      null,
      { status: "no_releases", current: { version: "0.2.0" }, latest: null },
      { status: "up_to_date", current: { version: "0.3.0" }, latest },
      { status: "ahead", current: { version: "0.4.0" }, latest },
      { status: "unknown_version", current: { version: "0.3.0-rc.1" }, latest: null },
      { status: "off", current: { version: "0.2.0" }, latest: null },
    ];
    for (const value of cases) {
      peek.mockReturnValue(value);
      expect(await updateNotices(person)).toEqual([]);
    }
  });
});
