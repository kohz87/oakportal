import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { createForm } from "@/server/forms/create-form";
import { handleMcpRequest } from "@/server/mcp/handle-mcp-request";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { setToolEnabled } from "@/server/mcp/set-tool-enabled";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

type Grant = [string, "READ" | "CREATE" | "UPDATE" | "DELETE"];
const MCP_GRANTS: Grant[] = [["mcp", "READ"], ["mcp", "CREATE"], ["mcp", "UPDATE"]];
const DATA_GRANTS: Grant[] = [
  ["esigning", "READ"], ["esigning", "CREATE"], ["forms", "READ"], ["forms", "CREATE"], ["billing", "READ"], ["deadlines", "READ"],
];
const NEW_TOOLS = ["list_envelopes", "get_envelope", "list_forms", "list_form_responses", "list_billing_occurrences", "get_deadline"];

let db: PrismaClient;
const workspaces: string[] = [];

async function tenant(label: string, grants: Grant[]) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, grants);
  await makeMembership(user.id, workspaceId, role.id);
  return { workspaceId, ctx: personCtx(user.id, workspaceId, role.id) };
}

async function callTool(token: string, name: string, args: Record<string, unknown>) {
  const ip = "127.0.0.1";
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "x-oak-socket-ip": ip,
    "x-oak-socket-sig": signSocketIp(ip, process.env.SESSION_SECRET!),
    authorization: "Bearer " + token,
  };
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
  const res = await handleMcpRequest(new Request("http://localhost/mcp", { method: "POST", headers, body }));
  const json = (await res.json()) as { result: { isError?: boolean; content: { text: string }[] } };
  return { isError: json.result.isError === true, text: json.result.content[0]?.text ?? "" };
}

beforeAll(async () => {
  db = await loadTestDb();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "mcp:token:" } } });
  await db.$disconnect();
});

describe("MCP read tools for e-signing, forms, billing and deadlines", () => {
  it("reads an envelope and a form, with no signer emails, links or file hashes", async () => {
    const t = await tenant("mcp-read-new", [...MCP_GRANTS, ...DATA_GRANTS]);
    const { envelopeId } = await createEnvelopeDraft(t.ctx, { title: "Engagement letter for Harbourline Logistics" });
    const form = await createForm(t.ctx, { title: "Client onboarding" });
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: NEW_TOOLS, expiresInDays: 30 });

    const list = await callTool(made.token, "list_envelopes", { status: "all" });
    expect(list.isError).toBe(false);
    expect(list.text).toContain("Engagement letter for Harbourline Logistics");

    const one = await callTool(made.token, "get_envelope", { envelopeId });
    expect(one.isError).toBe(false);
    const view = JSON.parse(one.text) as Record<string, unknown>;
    expect(view.title).toBe("Engagement letter for Harbourline Logistics");
    expect(Object.keys(view)).not.toContain("fields");
    expect(one.text).not.toMatch(/accessToken|certificateId|sha256|"email"/);

    const forms = await callTool(made.token, "list_forms", {});
    expect(forms.text).toContain("Client onboarding");
    const responses = await callTool(made.token, "list_form_responses", { formId: form.id });
    expect(responses.isError).toBe(false);
    expect(JSON.parse(responses.text)).toEqual([]);

    const billing = await callTool(made.token, "list_billing_occurrences", { tab: "all", limit: 5 });
    expect(billing.isError).toBe(false);
    expect(JSON.parse(billing.text).items).toEqual([]);

    const missing = await callTool(made.token, "get_deadline", { deadlineId: "no-such-deadline" });
    expect(missing.isError).toBe(true);
  });

  it("uses the creator's permissions and the tool switch", async () => {
    const t = await tenant("mcp-read-perms", [...MCP_GRANTS, ["esigning", "READ"]]);
    const made = await createAgentToken(t.ctx, { name: "Score", scopes: ["list_envelopes", "list_forms"], expiresInDays: 30 });
    expect((await callTool(made.token, "list_envelopes", {})).isError).toBe(false);
    expect((await callTool(made.token, "list_forms", {})).isError).toBe(true);
    await setToolEnabled(t.ctx, { toolName: "list_envelopes", enabled: false });
    expect((await callTool(made.token, "list_envelopes", {})).isError).toBe(true);
  });
});
