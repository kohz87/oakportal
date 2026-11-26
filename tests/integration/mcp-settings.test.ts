import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { MCP_TOOL_CATALOGUE } from "@/lib/mcp/tool-catalogue";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { connectScore } from "@/server/mcp/connect-score";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { disconnectScore } from "@/server/mcp/disconnect-score";
import { getScoreConnection } from "@/server/mcp/get-score-connection";
import { isScoreConnected } from "@/server/home/is-score-connected";
import { listAgentTokens } from "@/server/mcp/list-agent-tokens";
import { listToolSettings } from "@/server/mcp/list-tool-settings";
import { revokeAgentToken } from "@/server/mcp/revoke-agent-token";
import { setToolEnabled } from "@/server/mcp/set-tool-enabled";
import type { Ctx } from "@/lib/ctx/types";

let db: PrismaClient;
const created: string[] = [];
const FULL = [
  ["mcp", "READ"],
  ["mcp", "CREATE"],
  ["mcp", "UPDATE"],
  ["mcp", "DELETE"],
] as const;

async function workspaceWith(label: string, grants: readonly (readonly [string, string])[]): Promise<{ ws: TestWorkspace; ctx: Ctx }> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  const user = await makeUser({ name: "Arjun Nair" });
  const role = await makeRole(ws.workspaceId, grants as [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][]);
  return { ws, ctx: personCtx(user.id, ws.workspaceId, role.id) };
}

beforeAll(async () => {
  db = await loadTestDb();
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

describe("MCP tools, agent tokens and the Score connection", () => {
  it("switches a tool off, and the off tool is missing from new tokens", async () => {
    const { ctx } = await workspaceWith("mcp-switch", FULL);
    await setToolEnabled(ctx, { toolName: "create_task_proposal", enabled: false });
    const settings = await listToolSettings(ctx);
    expect(settings.find((t) => t.name === "create_task_proposal")?.enabled).toBe(false);
    expect(settings.find((t) => t.name === "search_companies")?.enabled).toBe(true);
    expect(settings).toHaveLength(MCP_TOOL_CATALOGUE.length);
    await expect(
      createAgentToken(ctx, { name: "Kopi Lane agent", scopes: ["create_task_proposal"], expiresInDays: 30 }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(setToolEnabled(ctx, { toolName: "not_a_tool", enabled: true })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("makes a token once, stores only its hash and prefix, and never lists the hash", async () => {
    const { ctx } = await workspaceWith("mcp-token", FULL);
    const created = await createAgentToken(ctx, {
      name: "Claude Desktop",
      scopes: ["search_companies", "get_company"],
      expiresInDays: 90,
    });
    expect(created.token.startsWith("oak_")).toBe(true);
    const row = await db.agentToken.findUnique({ where: { id: created.id } });
    expect(row?.tokenHash).toBe(createHash("sha256").update(created.token).digest("hex"));
    expect(row?.tokenPrefix).toBe(created.token.slice(0, 8));
    expect(JSON.stringify(row)).not.toContain(created.token);
    expect(row?.scopes.sort()).toEqual(["get_company", "search_companies"]);
    expect(row?.expiresAt).not.toBeNull();
    const listed = await listAgentTokens(ctx);
    expect(listed).toHaveLength(1);
    expect(Object.keys(listed[0]!)).not.toContain("tokenHash");
  });

  it("revokes a token at once and refuses a second revoke", async () => {
    const { ctx } = await workspaceWith("mcp-revoke", FULL);
    const created = await createAgentToken(ctx, { name: "Claude Code", scopes: ["list_tasks"], expiresInDays: null });
    await revokeAgentToken(ctx, { tokenId: created.id });
    const row = await db.agentToken.findUnique({ where: { id: created.id } });
    expect(row?.revokedAt).not.toBeNull();
    await expect(revokeAgentToken(ctx, { tokenId: created.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("connects Score once with a token of the enabled tools, and disconnects by revoking it", async () => {
    const { ctx } = await workspaceWith("mcp-score", FULL);
    await setToolEnabled(ctx, { toolName: "request_documents_proposal", enabled: false });
    expect(await isScoreConnected(ctx)).toBe(false);
    const connected = await connectScore(ctx, { baseUrl: "https://score.example.com" });
    expect(connected.token.startsWith("oak_")).toBe(true);
    expect(connected.scopes).not.toContain("request_documents_proposal");
    expect(await isScoreConnected(ctx)).toBe(true);
    const connection = await getScoreConnection(ctx);
    expect(connection?.status).toBe("CONNECTED");
    expect(connection?.token?.tokenPrefix).toBe(connected.token.slice(0, 8));
    await expect(connectScore(ctx, { baseUrl: "https://score.example.com" })).rejects.toBeInstanceOf(ConflictError);

    const result = await disconnectScore(ctx);
    expect(result.disconnected).toBe(true);
    expect(await isScoreConnected(ctx)).toBe(false);
    const token = await db.agentToken.findFirst({ where: { id: connection?.token?.id ?? "" } });
    expect(token?.revokedAt).not.toBeNull();
  });

  it("refuses an agent, and a reader without mcp:create", async () => {
    const { ctx } = await workspaceWith("mcp-perm", FULL);
    await expect(
      createAgentToken({ ...ctx, actor: "agent" }, { name: "Agent", scopes: ["list_tasks"], expiresInDays: 30 }),
    ).rejects.toBeInstanceOf(PermissionError);
    const reader = await workspaceWith("mcp-reader", [["mcp", "READ"]]);
    await expect(
      createAgentToken(reader.ctx, { name: "Reader", scopes: ["list_tasks"], expiresInDays: 30 }),
    ).rejects.toBeInstanceOf(PermissionError);
    await expect(connectScore(reader.ctx, { baseUrl: "https://score.example.com" })).rejects.toBeInstanceOf(PermissionError);
  });
});
