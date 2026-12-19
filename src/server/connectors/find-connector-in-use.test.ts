import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ connector: { findMany } }) }));

import { findConnectorInUse } from "./find-connector-in-use";

// Made-up rows; the test never decrypts or prints them.
const row = (id: string, isDefault: boolean) => ({ id, type: "AI", status: "ENABLED", isDefault, name: "ZZ UX TEST " + id });
const ctx = { workspaceId: "zz-workspace" } as unknown as Ctx;

describe("findConnectorInUse", () => {
  beforeEach(() => vi.clearAllMocks());

  it("asks only for enabled connectors of the type, oldest first", async () => {
    findMany.mockResolvedValue([]);
    await findConnectorInUse(ctx, "AI");
    expect(findMany).toHaveBeenCalledWith({ where: { type: "AI", status: "ENABLED" }, orderBy: { createdAt: "asc" } });
  });

  it("reports nothing and no need for a default when there are no rows", async () => {
    findMany.mockResolvedValue([]);
    expect(await findConnectorInUse(ctx, "AI")).toEqual({ connector: null, needsDefault: false });
  });

  it("uses the one enabled connector even when it is not the default", async () => {
    findMany.mockResolvedValue([row("zz-one", false)]);
    expect(await findConnectorInUse(ctx, "AI")).toEqual({ connector: row("zz-one", false), needsDefault: false });
  });

  it("uses nothing and asks for a default when two are enabled and none is the default", async () => {
    findMany.mockResolvedValue([row("zz-one", false), row("zz-two", false)]);
    expect(await findConnectorInUse(ctx, "AI")).toEqual({ connector: null, needsDefault: true });
  });

  it("uses the default when two are enabled and one is the default", async () => {
    findMany.mockResolvedValue([row("zz-one", false), row("zz-two", true)]);
    expect(await findConnectorInUse(ctx, "AI")).toEqual({ connector: row("zz-two", true), needsDefault: false });
  });
});
