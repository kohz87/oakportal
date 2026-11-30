import { describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { ACT_TOOL_NAMES } from "@/lib/mcp/act-tool-names";
import { agentActPasses } from "./agent-act-passes";

const base: Ctx = { userId: "user-1", workspaceId: "ws-1", roleId: "role-1", actor: "agent", channel: "mcp", agentAct: "send_client_email" };

describe("agentActPasses", () => {
  it("passes only for the tool named on the ctx", () => {
    for (const name of ACT_TOOL_NAMES) {
      expect(agentActPasses(base, name)).toBe(name === "send_client_email");
    }
  });

  it("refuses an agent with no agentAct", () => {
    expect(agentActPasses({ ...base, agentAct: undefined }, "send_client_email")).toBe(false);
  });

  it("refuses a person, a system ctx and a client link even when agentAct is set", () => {
    expect(agentActPasses({ ...base, actor: "person", channel: "portal" }, "send_client_email")).toBe(false);
    expect(agentActPasses({ ...base, actor: "system", channel: "system", userId: null }, "send_client_email")).toBe(false);
    expect(agentActPasses({ ...base, actor: "person", channel: "client-link" }, "send_client_email")).toBe(false);
  });

  it("refuses an agent on the score channel, and an agent with no user", () => {
    expect(agentActPasses({ ...base, channel: "score" }, "send_client_email")).toBe(false);
    expect(agentActPasses({ ...base, userId: null }, "send_client_email")).toBe(false);
  });
});
