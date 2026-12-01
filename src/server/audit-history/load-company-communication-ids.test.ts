import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ hasPermission: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: mocks.hasPermission }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ communication: { findMany: mocks.findMany } }) }));

import { loadCompanyCommunicationIds } from "./load-company-communication-ids";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;
const allow = (...granted: string[]) => mocks.hasPermission.mockImplementation(async (_ctx: Ctx, resource: string) => granted.includes(resource));

describe("loadCompanyCommunicationIds", () => {
  beforeEach(() => {
    mocks.hasPermission.mockReset();
    mocks.findMany.mockReset().mockResolvedValue([{ id: "m1" }, { id: "m2" }]);
  });

  it("is null, and reads nothing, for someone who may read neither communication nor audit", async () => {
    allow("companies");
    expect(await loadCompanyCommunicationIds(ctx, "co1")).toBeNull();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("gives the ids of the company's calls, meetings and notes to someone who may read communication", async () => {
    allow("communication");
    expect(await loadCompanyCommunicationIds(ctx, "co1")).toEqual(["m1", "m2"]);
    expect(mocks.findMany.mock.calls[0][0].where).toEqual({ companyId: "co1", channel: { in: ["CALL", "MEETING", "NOTE"] } });
  });

  it("gives them to someone who may read audit, too", async () => {
    allow("audit");
    expect(await loadCompanyCommunicationIds(ctx, "co1")).toEqual(["m1", "m2"]);
  });
});
