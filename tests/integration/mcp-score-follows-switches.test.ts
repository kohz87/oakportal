import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { handleMcpRequest } from "@/server/mcp/handle-mcp-request";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { connectScore } from "@/server/mcp/connect-score";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { disconnectScore } from "@/server/mcp/disconnect-score";
import { SCORE_TOKEN_NAME } from "@/server/mcp/score-token-name";
import { revokeAgentToken } from "@/server/mcp/revoke-agent-token";
import { setToolEnabled } from "@/server/mcp/set-tool-enabled";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

let db: PrismaClient;
const workspaces: string[] = [];

function post(body: unknown, token: string): Promise<Response> {
  const ip = "127.0.0.1";
  return handleMcpRequest(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "x-oak-socket-ip": ip,
        "x-oak-socket-sig": signSocketIp(ip, process.env.SESSION_SECRET!),
        authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    }),
  );
}

async function names(token: string): Promise<string[]> {
  const res = await post({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }, token);
  const body = (await res.json()) as { result: { tools: { name: string }[] } };
  return body.result.tools.map((t) => t.name);
}

// True when the call reached the tool; false when the endpoint refused it as unknown or out of scope.
async function callReaches(token: string, name: string): Promise<boolean> {
  const res = await post({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: { query: "Kopi" } } }, token);
  const body = (await res.json()) as { result?: { isError?: boolean; content: { text: string }[] }; error?: unknown };
  if (body.error) return false;
  return !/switched off|not allowed|not found|unknown|disabled/i.test(body.result?.content[0]?.text ?? "");
}

// What the endpoint says to a tool that is off for the token: unknown to it (not listed) or refused at call time.
const REFUSED = /not found|switched off or not allowed/;

// The call's answer text, so a test can tell "refused by the switch or scope" from any other result of reaching the tool.
async function callText(token: string, name: string): Promise<string> {
  const res = await post({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: {} } }, token);
  const body = (await res.json()) as { result?: { content: { text: string }[] } };
  return body.result?.content[0]?.text ?? "";
}

beforeAll(async () => {
  db = await loadTestDb();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "mcp:token:" } } });
  await db.$disconnect();
});

describe("the Score token follows the switches", () => {
  it("sees a tool switched on after connecting, loses it when switched off; others do not", async () => {
    process.env.MCP_ALLOW_LAN = "true";
    const { workspaceId } = await createTestWorkspace(db, "mcp-follow");
    workspaces.push(workspaceId);
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, [
      ["mcp", "READ"], ["mcp", "CREATE"], ["mcp", "UPDATE"], ["mcp", "DELETE"], ["companies", "READ"],
    ]);
    await makeMembership(user.id, workspaceId, role.id);
    const ctx = personCtx(user.id, workspaceId, role.id);

    const hand = await createAgentToken(ctx, { name: SCORE_TOKEN_NAME, scopes: ["get_company"], expiresInDays: 30 });
    await setToolEnabled(ctx, { toolName: "search_companies", enabled: false });
    const score = await connectScore(ctx, { baseUrl: "http://127.0.0.1:8740" });
    expect(await names(score.token)).not.toContain("search_companies");

    await setToolEnabled(ctx, { toolName: "search_companies", enabled: true });
    expect(await names(score.token)).toContain("search_companies");
    expect(await callReaches(score.token, "search_companies")).toBe(true);
    expect(await names(hand.token)).toEqual(["get_company"]);
    expect(await callReaches(hand.token, "search_companies")).toBe(false);

    await setToolEnabled(ctx, { toolName: "search_companies", enabled: false });
    expect(await names(score.token)).not.toContain("search_companies");
    expect(await callReaches(score.token, "search_companies")).toBe(false);

    // Named like the Score token, yet not the connection's token, so it never follows (the match is by id, not by name).
    expect(await names(hand.token)).toEqual(["get_company"]);

    await setToolEnabled(ctx, { toolName: "search_companies", enabled: true });
    await disconnectScore(ctx);
    expect((await post({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }, score.token)).status).toBe(401);

    await revokeAgentToken(ctx, { tokenId: hand.id });
    expect((await post({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }, hand.token)).status).toBe(401);
  });

  async function scoreWorkspace(label: string) {
    const { workspaceId } = await createTestWorkspace(db, label);
    workspaces.push(workspaceId);
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, [
      ["mcp", "READ"], ["mcp", "CREATE"], ["mcp", "UPDATE"], ["mcp", "DELETE"], ["companies", "READ"], ["billing", "READ"], ["billing", "UPDATE"],
    ]);
    await makeMembership(user.id, workspaceId, role.id);
    return { workspaceId, ctx: personCtx(user.id, workspaceId, role.id) };
  }

  it("does not follow the switches once its connection is no longer CONNECTED, even with the token not revoked", async () => {
    process.env.MCP_ALLOW_LAN = "true";
    const { workspaceId, ctx } = await scoreWorkspace("mcp-follow-dis");
    await setToolEnabled(ctx, { toolName: "search_companies", enabled: false });
    const score = await connectScore(ctx, { baseUrl: "http://127.0.0.1:8740" });
    await setToolEnabled(ctx, { toolName: "search_companies", enabled: true });
    expect(await names(score.token)).toContain("search_companies");

    // The connection row says DISCONNECTED but still points at the token, which is live: the only thing left to refuse is the status.
    await db.scoreConnection.update({ where: { workspaceId }, data: { status: "DISCONNECTED" } });
    expect(await db.agentToken.count({ where: { workspaceId, revokedAt: null } })).toBe(1);
    const listed = await names(score.token);
    expect(listed).not.toContain("search_companies");
    expect(listed).toContain("get_company");
    expect(await callReaches(score.token, "search_companies")).toBe(false);
  });

  it("makes an act tool callable by the Score token as soon as it is switched on, and not before", async () => {
    process.env.MCP_ALLOW_LAN = "true";
    const { ctx } = await scoreWorkspace("mcp-follow-act");
    const score = await connectScore(ctx, { baseUrl: "http://127.0.0.1:8740" });
    expect(await names(score.token)).not.toContain("mark_occurrences_billed");
    expect(await callText(score.token, "mark_occurrences_billed")).toMatch(REFUSED);

    await setToolEnabled(ctx, { toolName: "mark_occurrences_billed", enabled: true });
    expect(await names(score.token)).toContain("mark_occurrences_billed");
    // It reaches the tool: whatever it answers (no valid input here), it is not the switch or scope refusal.
    expect(await callText(score.token, "mark_occurrences_billed")).not.toMatch(REFUSED);

    await setToolEnabled(ctx, { toolName: "mark_occurrences_billed", enabled: false });
    expect(await names(score.token)).not.toContain("mark_occurrences_billed");
    expect(await callText(score.token, "mark_occurrences_billed")).toMatch(REFUSED);
  });
});
