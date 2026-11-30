import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { findCatalogueTool } from "@/lib/mcp/find-catalogue-tool";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import type { McpToolHandler } from "@/server/mcp/mcp-tool-types";
import { MCP_TOOL_HANDLERS } from "@/server/mcp/tools/registry";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

// Real catalogue names (one per kind) with stub bodies, so only runMcpTool's ctx handling is under test.
const seen = new Map<string, string | undefined>();
function stub(name: string): McpToolHandler {
  const meta = findCatalogueTool(name);
  if (!meta) throw new Error("Not in the catalogue: " + name);
  return {
    ...meta,
    inputShape: {},
    run: async (ctx) => {
      seen.set(name, ctx.agentAct);
      return { ok: true };
    },
  };
}

let workspaceId = "";
let ctx: Ctx;

beforeAll(async () => {
  ({ workspaceId } = await createTestWorkspace(db, "act-ctx"));
  ctx = { userId: null, workspaceId, roleId: null, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
  // An act tool is off until an Admin switches it on, so the test switches the one it uses on.
  await db.mcpToolSetting.create({ data: { workspaceId, toolName: "send_client_email", enabled: true } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("runMcpTool ctx", () => {
  it.each([
    ["send_client_email", "send_client_email"],
    ["search_companies", undefined],
    ["create_task_proposal", undefined],
    ["post_task_report", undefined],
  ])("%s runs with agentAct %s", async (name, expected) => {
    const result = await runMcpTool({ ctx, tool: stub(name), args: {}, scopes: [name], tokenId: "token-ctx" });
    expect(result.isError).toBeFalsy();
    expect(seen.get(name)).toBe(expected);
  });

  it("never mutates the caller's ctx", () => {
    expect(ctx.agentAct).toBeUndefined();
  });
});

describe("act tool inputs", () => {
  it("every registered act handler takes an idempotencyKey", () => {
    const acts = MCP_TOOL_HANDLERS.filter((tool) => tool.kind === "act");
    expect(acts.length).toBe(6);
    for (const tool of acts) expect(Object.keys(tool.inputShape), tool.name).toContain("idempotencyKey");
  });
});
