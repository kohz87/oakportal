import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { GET, POST } from "@/app/mcp/route";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The MCP route as the server calls it: the socket gate, the bearer token, one message per request. The protocol
// itself is tested in mcp-server.test.ts; this file checks the route's refusals and one happy call.
const workspaces: string[] = [];
const originalLan = process.env.MCP_ALLOW_LAN;

beforeAll(() => {
  delete process.env.MCP_ALLOW_LAN;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  if (originalLan === undefined) delete process.env.MCP_ALLOW_LAN;
  else process.env.MCP_ALLOW_LAN = originalLan;
});

async function tokenFor(scopes: string[]): Promise<string> {
  const ws = await makeWorkspace("mcp-route");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, [
    ["mcp", "READ"],
    ["mcp", "CREATE"],
    ["companies", "READ"],
  ]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const made = await createAgentToken(personCtx(user.id, ws.id, role.id), { name: "Score", scopes, expiresInDays: 30 });
  return made.token;
}

function mcpRequest(body: unknown, options: { token?: string; ip?: string } = {}): Request {
  const ip = options.ip ?? "127.0.0.1";
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "x-oak-socket-ip": ip,
    "x-oak-socket-sig": signSocketIp(ip, process.env.SESSION_SECRET!),
  };
  if (options.token) headers.authorization = "Bearer " + options.token;
  return new Request("http://localhost/mcp", { method: "POST", headers, body: JSON.stringify(body) });
}

const rpc = (method: string, params: Record<string, unknown> = {}, id = 1) => ({ jsonrpc: "2.0", id, method, params });

describe("POST /mcp refusals", () => {
  it("answers 401 with no bearer token", async () => {
    const res = await POST(mcpRequest(rpc("initialize")));
    expect(res.status).toBe(401);
    expect(await res.text()).toContain("Send the agent token");
  });

  it("answers 401 for a token that is not recognised", async () => {
    const res = await POST(mcpRequest(rpc("initialize"), { token: "oak_not-a-real-token" }));
    expect(res.status).toBe(401);
    expect(await res.text()).toContain("not recognised");
  });

  it("answers 403 from a socket that is not this machine", async () => {
    const token = await tokenFor(["search_companies"]);
    const res = await POST(mcpRequest(rpc("initialize"), { token, ip: "203.0.113.7" }));
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("answers only from this machine");
  });

  it("answers 400 for a JSON-RPC batch", async () => {
    const token = await tokenFor(["search_companies"]);
    const res = await POST(mcpRequest([rpc("initialize"), rpc("tools/list", {}, 2)], { token }));
    expect(res.status).toBe(400);
  });

  it("answers 401 to GET without a token", async () => {
    const req = new Request("http://localhost/mcp", {
      method: "GET",
      headers: { "x-oak-socket-ip": "127.0.0.1", "x-oak-socket-sig": signSocketIp("127.0.0.1", process.env.SESSION_SECRET!) },
    });
    expect((await GET(req)).status).toBe(401);
  });
});

describe("POST /mcp happy path", () => {
  it("answers initialize and lists only the tools in the token's scopes", async () => {
    const token = await tokenFor(["search_companies"]);
    const init = await POST(mcpRequest(rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "route-test", version: "1.0.0" } }), { token }));
    expect(init.status).toBe(200);
    expect(((await init.json()) as { result: { serverInfo: { name: string } } }).result.serverInfo.name).toBe("oakportal");

    const list = await POST(mcpRequest(rpc("tools/list", {}, 2), { token }));
    expect(list.status).toBe(200);
    const names = ((await list.json()) as { result: { tools: { name: string }[] } }).result.tools.map((tool) => tool.name);
    expect(names).toEqual(["search_companies"]);
  });
});
