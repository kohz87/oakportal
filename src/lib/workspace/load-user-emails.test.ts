import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/client", () => ({ db: { user: { findMany } } }));

import { loadUserEmails } from "./load-user-emails";

const ctx = { workspaceId: "w1" } as Ctx;

beforeEach(() => findMany.mockReset());

describe("loadUserEmails", () => {
  it("asks for nothing when there are no ids", async () => {
    expect((await loadUserEmails(ctx, [])).size).toBe(0);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("looks up each id once, only for members of the caller's workspace, selecting only id and email", async () => {
    findMany.mockResolvedValue([{ id: "u1", email: "koh@example.test" }]);
    const emails = await loadUserEmails(ctx, ["u1", "u2", "u1"]);
    expect(findMany).toHaveBeenCalledWith({
      where: { id: { in: ["u1", "u2"] }, memberships: { some: { workspaceId: "w1" } } },
      select: { id: true, email: true },
    });
    expect([...emails]).toEqual([["u1", "koh@example.test"]]);
  });
});
