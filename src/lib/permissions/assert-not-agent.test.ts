import { describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { assertPersonWrite as assertCoa } from "@/server/coa/assert-person-write";
import { assertPersonWrite as assertFx } from "@/server/fx/assert-person-write";
import { assertPersonWrite as assertVault } from "@/server/vault/assert-person-write";
import { assertPersonCtx as assertBilling } from "@/server/billing/assert-person-ctx";
import { assertNotAgent } from "./assert-not-agent";

const base: Ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" };
const agent: Ctx = { ...base, actor: "agent", channel: "mcp" };
const system: Ctx = { ...base, userId: null, roleId: null, actor: "system", channel: "system" };

describe("assertNotAgent", () => {
  it("refuses an agent with the given message and lets a person and the system pass", () => {
    expect(() => assertNotAgent(agent, "Nope.")).toThrow(new PermissionError("Nope."));
    expect(() => assertNotAgent(base, "Nope.")).not.toThrow();
    expect(() => assertNotAgent(system, "Nope.")).not.toThrow();
  });
  it("is the guard behind the coa, fx, vault and billing modules", () => {
    for (const guard of [assertCoa, assertFx, assertVault, assertBilling]) {
      expect(() => guard(agent)).toThrow(PermissionError);
      expect(() => guard(base)).not.toThrow();
      expect(() => guard(system)).not.toThrow();
    }
  });
});
