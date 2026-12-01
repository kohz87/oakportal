import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { MCP_TOOL_CATALOGUE } from "@/lib/mcp/tool-catalogue";
import { createCompany } from "@/server/companies/create-company";
import { handleMcpRequest } from "@/server/mcp/handle-mcp-request";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { setToolEnabled } from "@/server/mcp/set-tool-enabled";
import { MCP_TOOL_HANDLERS } from "@/server/mcp/tools/registry";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

type Grant = [string, "READ" | "CREATE" | "UPDATE" | "DELETE"];

const GRANTS: Grant[] = [
  ["mcp", "READ"], ["mcp", "CREATE"], ["mcp", "UPDATE"], ["mcp", "DELETE"],
  ["companies", "READ"], ["companies", "CREATE"],
  ["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"],
  ["intake", "READ"], ["intake", "UPDATE"], ["contacts", "READ"],
];

let db: PrismaClient;
const workspaces: string[] = [];
const originalLan = process.env.MCP_ALLOW_LAN;

// A workspace with one person (the token creator) holding GRANTS.
async function tenant(label: string, grants: Grant[] = GRANTS) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, grants);
  await makeMembership(user.id, workspaceId, role.id);
  return { workspaceId, userId: user.id, roleId: role.id, ctx: personCtx(user.id, workspaceId, role.id) };
}

function rpc(method: string, params: Record<string, unknown> = {}, id: number = 1) {
  return { jsonrpc: "2.0", id, method, params };
}

// A POST to the endpoint from the given socket address (loopback unless a test says otherwise).
// The socket address is signed the way server.mjs signs it, unless a test asks for an unsigned one.
function mcpPost(body: unknown, options: { token?: string; ip?: string; unsigned?: boolean } = {}): Promise<Response> {
  const ip = options.ip ?? "127.0.0.1";
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "x-oak-socket-ip": ip,
  };
  if (!options.unsigned) headers["x-oak-socket-sig"] = signSocketIp(ip, process.env.SESSION_SECRET!);
  if (options.token) headers.authorization = "Bearer " + options.token;
  return handleMcpRequest(new Request("http://localhost/mcp", { method: "POST", headers, body: JSON.stringify(body) }));
}

async function callTool(token: string, name: string, args: Record<string, unknown>) {
  const res = await mcpPost(rpc("tools/call", { name, arguments: args }, 3), { token });
  return { status: res.status, body: (await res.json()) as { result?: { isError?: boolean; content: { text: string }[] }; error?: unknown } };
}

async function listToolNames(token: string): Promise<string[]> {
  const res = await mcpPost(rpc("tools/list", {}, 2), { token });
  const body = (await res.json()) as { result: { tools: { name: string }[] } };
  return body.result.tools.map((tool) => tool.name).sort();
}

function uniqueUen(): string {
  return "2026" + String(Math.floor(Math.random() * 100000)).padStart(5, "0") + "K";
}

beforeAll(async () => {
  db = await loadTestDb();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "mcp:token:" } } });
  if (originalLan === undefined) delete process.env.MCP_ALLOW_LAN;
  else process.env.MCP_ALLOW_LAN = originalLan;
  delete process.env.APP_SURFACE;
  await db.$disconnect();
});

describe("Oakportal MCP server", () => {
  it("answers initialize with the server name", async () => {
    const t = await tenant("mcp-init");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    const res = await mcpPost(
      rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "mcp-test", version: "1.0.0" } }),
      { token: made.token },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { result: { serverInfo: { name: string } } };
    expect(body.result.serverInfo.name).toBe("oakportal");
  });

  it("keeps the tool registry and the catalogue in step", () => {
    const handlerNames = MCP_TOOL_HANDLERS.map((tool) => tool.name).sort();
    const catalogueNames = MCP_TOOL_CATALOGUE.map((tool) => tool.name).sort();
    expect(handlerNames).toEqual(catalogueNames);
  });

  it("lists only tools that are in the token's scopes and switched on", async () => {
    const t = await tenant("mcp-list");
    const made = await createAgentToken(t.ctx, {
      name: "Score",
      scopes: ["search_companies", "get_company", "create_task_proposal"],
      expiresInDays: 30,
    });
    expect(await listToolNames(made.token)).toEqual(["create_task_proposal", "get_company", "search_companies"]);
    await setToolEnabled(t.ctx, { toolName: "get_company", enabled: false });
    expect(await listToolNames(made.token)).toEqual(["create_task_proposal", "search_companies"]);
  });

  it("runs a read tool and keeps the public UEN in its output", async () => {
    const t = await tenant("mcp-read");
    const uen = uniqueUen();
    await createCompany(t.ctx, { uen, name: "Kopi Lane Holdings Pte Ltd" });
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    const out = await callTool(made.token, "search_companies", { search: "Kopi Lane" });
    expect(out.status).toBe(200);
    const text = out.body.result?.content[0]?.text ?? "";
    expect(text).toContain("Kopi Lane Holdings Pte Ltd");
    expect(text).toContain(uen);
  });

  it("turns an agent task write into a PENDING proposal, not a task", async () => {
    const t = await tenant("mcp-write");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["create_task_proposal"], expiresInDays: 30 });
    const out = await callTool(made.token, "create_task_proposal", { title: "File the annual return for Kopi Lane", internal: true });
    const payload = JSON.parse(out.body.result?.content[0]?.text ?? "{}") as { proposed: boolean; proposalId: string };
    expect(payload.proposed).toBe(true);
    const proposal = await db.proposal.findUnique({ where: { id: payload.proposalId } });
    expect(proposal?.workspaceId).toBe(t.workspaceId);
    expect(proposal?.status).toBe("PENDING");
    expect(proposal?.resource).toBe("tasks");
    expect(await db.task.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
  });

  it("writes a Via Score note to an intake item and audits it on the MCP channel", async () => {
    const t = await tenant("mcp-note");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["create_task_proposal", "add_intake_note"], expiresInDays: 30 });
    const proposed = await callTool(made.token, "create_task_proposal", { title: "Confirm the registered address", internal: true });
    const { proposalId } = JSON.parse(proposed.body.result?.content[0]?.text ?? "{}") as { proposalId: string };
    const out = await callTool(made.token, "add_intake_note", { proposalId, note: "Client confirmed by phone" });
    expect(out.body.result?.isError).toBeFalsy();
    const note = await db.auditLog.findFirst({ where: { workspaceId: t.workspaceId, action: "INTAKE_NOTE_VIA_SCORE", resourceId: proposalId } });
    expect(note?.channel).toBe("MCP");
    expect(note?.actorName).toBe("Score (agent)");
    expect(note?.summary).toContain("Via Score");
    const calls = await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: "MCP_TOOL_CALLED", channel: "MCP" } });
    expect(calls).toBe(2);
  });

  it("reports an error for a report on a task that does not exist", async () => {
    const t = await tenant("mcp-report");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["add_task_comment"], expiresInDays: 30 });
    const out = await callTool(made.token, "add_task_comment", { taskId: "no-such-task", comment: "Started" });
    expect(out.body.result?.isError).toBe(true);
    expect(out.body.result?.content[0]?.text).toBe("Task not found.");
  });

  it("refuses a revoked or expired token with 401", async () => {
    const t = await tenant("mcp-revoked");
    const revoked = await createAgentToken(t.ctx, { name: "Old", scopes: ["search_companies"], expiresInDays: 30 });
    await db.agentToken.update({ where: { id: revoked.id }, data: { revokedAt: new Date() } });
    expect((await mcpPost(rpc("tools/list"), { token: revoked.token })).status).toBe(401);

    const expired = await createAgentToken(t.ctx, { name: "Stale", scopes: ["search_companies"], expiresInDays: 30 });
    await db.agentToken.update({ where: { id: expired.id }, data: { expiresAt: new Date("2020-01-01T00:00:00Z") } });
    expect((await mcpPost(rpc("tools/list"), { token: expired.token })).status).toBe(401);
    expect((await mcpPost(rpc("tools/list"), { token: "oak_not-a-real-token" })).status).toBe(401);
  });

  it("refuses a token whose creator is suspended in the workspace with 403", async () => {
    const t = await tenant("mcp-suspended");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    await db.membership.update({
      where: { userId_workspaceId: { userId: t.userId, workspaceId: t.workspaceId } },
      data: { status: "SUSPENDED" },
    });
    expect((await mcpPost(rpc("tools/list"), { token: made.token })).status).toBe(403);
  });

  it("refuses a request from another machine with 403, unless MCP_ALLOW_LAN is on", async () => {
    const t = await tenant("mcp-lan");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    expect((await mcpPost(rpc("tools/list"), { token: made.token, ip: "10.0.0.5" })).status).toBe(403);
    process.env.MCP_ALLOW_LAN = "true";
    expect((await mcpPost(rpc("tools/list"), { token: made.token, ip: "10.0.0.5" })).status).toBe(200);
    delete process.env.MCP_ALLOW_LAN;
  });

  it("trusts the socket address only when server.mjs signed it", async () => {
    const t = await tenant("mcp-unsigned");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    expect((await mcpPost(rpc("tools/list"), { token: made.token, unsigned: true })).status).toBe(403);
    const forged = await handleMcpRequest(new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json", accept: "application/json, text/event-stream",
        authorization: "Bearer " + made.token, "x-oak-socket-ip": "127.0.0.1", "x-oak-socket-sig": "00".repeat(32),
      },
      body: JSON.stringify(rpc("tools/list")),
    }));
    expect(forged.status).toBe(403);
  });

  it("refuses /mcp behind TRUST_PROXY=true unless MCP_ALLOW_LAN=true", async () => {
    const t = await tenant("mcp-proxy");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    process.env.TRUST_PROXY = "true";
    try {
      expect((await mcpPost(rpc("tools/list"), { token: made.token })).status).toBe(403);
      process.env.MCP_ALLOW_LAN = "true";
      expect((await mcpPost(rpc("tools/list"), { token: made.token })).status).toBe(200);
    } finally {
      delete process.env.TRUST_PROXY;
      delete process.env.MCP_ALLOW_LAN;
    }
  });

  it("refuses JSON-RPC batches with 400", async () => {
    const t = await tenant("mcp-batch");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    const res = await mcpPost([rpc("tools/list", {}, 1), rpc("tools/list", {}, 2)], { token: made.token });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { message: string } }).error.message).toContain("Batches");
  });

  it("counts each tools/call atomically: parallel calls cannot pass the limit together", async () => {
    const t = await tenant("mcp-rate");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    await db.authAttempt.createMany({ data: Array.from({ length: 118 }, () => ({ key: "mcp:token:" + made.id })) });
    const calls = await Promise.all(
      Array.from({ length: 6 }, () => mcpPost(rpc("tools/call", { name: "search_companies", arguments: {} }, 5), { token: made.token })),
    );
    const statuses = calls.map((res) => res.status).sort();
    expect(statuses.filter((s) => s === 200)).toHaveLength(2);
    expect(statuses.filter((s) => s === 429)).toHaveLength(4);
  });

  it("refuses a token whose creator account is disabled with 403", async () => {
    const t = await tenant("mcp-disabled");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    await db.user.update({ where: { id: t.userId }, data: { status: "DISABLED" } });
    expect((await mcpPost(rpc("tools/list"), { token: made.token })).status).toBe(403);
  });

  it("needs tasks:update and intake:update for the report tools", async () => {
    const t = await tenant("mcp-report-perms", [["mcp", "READ"], ["mcp", "CREATE"], ["tasks", "READ"], ["intake", "READ"]]);
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["add_task_comment", "post_task_report", "add_intake_note"], expiresInDays: 30 });
    const comment = await callTool(made.token, "add_task_comment", { taskId: "t1", comment: "Started" });
    const report = await callTool(made.token, "post_task_report", { taskId: "t1", outcome: "DONE", summary: "Filed" });
    const note = await callTool(made.token, "add_intake_note", { proposalId: "p1", note: "Called" });
    for (const out of [comment, report, note]) {
      expect(out.body.result?.isError).toBe(true);
      expect(out.body.result?.content[0]?.text).not.toBe("Task not found.");
    }
    expect(await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: { endsWith: "_VIA_SCORE" } } })).toBe(0);
  });

  it("does not let an agent look up a contact by ID number", async () => {
    const t = await tenant("mcp-idoracle");
    const { hashIdNumber } = await import("@/lib/crypto/id-number/hash-id-number");
    await db.contact.create({
      data: { workspaceId: t.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan", idNumberHash: hashIdNumber("S1234567D") },
    });
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["list_contacts"], expiresInDays: 30 });
    const agentOut = await callTool(made.token, "list_contacts", { search: "S1234567D" });
    expect(JSON.parse(agentOut.body.result?.content[0]?.text ?? "[]")).toEqual([]);
    const { listContacts } = await import("@/server/contacts/list-contacts");
    expect(await listContacts(t.ctx, { search: "S1234567D" }, { matchIdNumber: true })).toHaveLength(1);
    // An agent never matches by ID number, even with the option on.
    expect(await listContacts({ ...t.ctx, actor: "agent", channel: "mcp" }, { search: "S1234567D" }, { matchIdNumber: true })).toHaveLength(0);
  });

  it("does not exist on the public surface", async () => {
    const t = await tenant("mcp-public");
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["search_companies"], expiresInDays: 30 });
    process.env.APP_SURFACE = "public";
    try {
      expect((await mcpPost(rpc("tools/list"), { token: made.token })).status).toBe(404);
    } finally {
      delete process.env.APP_SURFACE;
    }
  });
});
