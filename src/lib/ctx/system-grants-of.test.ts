import { describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { setSystemGrants } from "./system-grant-store";
import { systemGrantsOf } from "./system-grants-of";

function systemCtx(): Ctx {
  return { userId: null, workspaceId: "ws_kopi", roleId: null, actor: "system", channel: "system", actorName: "Deadline reconcile" };
}

describe("systemGrantsOf", () => {
  it("returns an empty set for a ctx with no grants", () => {
    expect(systemGrantsOf(systemCtx()).size).toBe(0);
  });

  it("returns the grants a ctx was given", () => {
    const ctx = systemCtx();
    setSystemGrants(ctx, new Set(["deadlines:create", "services:read"]));
    expect(systemGrantsOf(ctx).has("deadlines:create")).toBe(true);
    expect(systemGrantsOf(ctx).has("deadlines:delete")).toBe(false);
  });

  it("a spread copy of a ctx has no grants", () => {
    const ctx = systemCtx();
    setSystemGrants(ctx, new Set(["deadlines:create"]));
    const copy: Ctx = { ...ctx };
    expect(systemGrantsOf(copy).size).toBe(0);
    expect(systemGrantsOf(ctx).has("deadlines:create")).toBe(true);
  });

  it("stores a copy, so later changes to the input set do not reach the ctx", () => {
    const ctx = systemCtx();
    const input = new Set(["deadlines:create"]);
    setSystemGrants(ctx, input);
    input.add("deadlines:delete");
    expect(systemGrantsOf(ctx).has("deadlines:delete")).toBe(false);
  });
});
