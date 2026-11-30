import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { handleMcpRequest } from "@/server/mcp/handle-mcp-request";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

const workspaces: string[] = [];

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

async function filedDocument(grants: Parameters<typeof makeVaultUser>[1], label: string) {
  const user = await makeVaultUser(label, grants);
  workspaces.push(user.workspaceId);
  const upload = await uploadVaultDocument(user.ctx, {
    file: { name: "S1234567D-invoice.pdf", type: "application/pdf", bytes: await makePdfBytes(["Invoice for Harbourline Logistics"]) },
    companyId: user.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  const made = await createAgentToken(user.ctx, { name: "Score", scopes: ["get_document"], expiresInDays: 30 });
  return { user, documentId: upload.documentId, token: made.token };
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "mcp:token:" } } });
});

describe("MCP get_document", () => {
  it("returns the safe details of one vault document and never the file, page text or an ID number", async () => {
    const t = await filedDocument([["mcp", "READ"], ["mcp", "CREATE"], ["vault", "CREATE"], ["vault", "READ"]], "mcp-get-doc");
    const result = await callTool(t.token, "get_document", { documentId: t.documentId });
    expect(result.isError).toBe(false);
    const view = JSON.parse(result.text) as Record<string, unknown>;
    expect(view).toMatchObject({ id: t.documentId, category: "ACCOUNTS_PAYABLE", companyId: t.user.company.id, companyName: "Kopi Lane Holdings Pte. Ltd." });
    for (const key of ["pages", "extractedData", "file", "bytes", "content", "text"]) expect(view).not.toHaveProperty(key);
    expect(result.text).not.toContain("S1234567D");
    expect(result.text).not.toContain("Harbourline Logistics");
  });

  it("refuses a document the token creator cannot read, and one that does not exist", async () => {
    const noRead = await filedDocument([["mcp", "READ"], ["mcp", "CREATE"], ["vault", "CREATE"]], "mcp-get-doc-noread");
    expect((await callTool(noRead.token, "get_document", { documentId: noRead.documentId })).isError).toBe(true);
    const reader = await filedDocument([["mcp", "READ"], ["mcp", "CREATE"], ["vault", "CREATE"], ["vault", "READ"]], "mcp-get-doc-other");
    // Another workspace's document id is just not found for this token.
    expect((await callTool(reader.token, "get_document", { documentId: noRead.documentId })).isError).toBe(true);
  });
});
