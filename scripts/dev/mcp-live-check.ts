import "dotenv/config";
import { ctxForMembership } from "../../src/lib/auth/ctx-for-membership";
import { db } from "../../src/lib/db/client";
import { MCP_TOOL_CATALOGUE } from "../../src/lib/mcp/tool-catalogue";
import { createAgentToken } from "../../src/server/mcp/create-agent-token";
import { revokeAgentToken } from "../../src/server/mcp/revoke-agent-token";
import { mcpLivePost } from "./mcp-live-post";
import { rejectProposal } from "../../src/server/intake/reject-proposal";

// One-off check of the running app's /mcp endpoint over real HTTP. Run with: npx tsx scripts/dev/mcp-live-check.ts
// It makes a short-lived agent token for the seeded Admin (through the token service), calls initialize, tools/list,
// search_companies and create_task_proposal, then revokes the token (also on failure) and rejects the test proposal.
// It prints status codes and tool names only, never the token.
const URL_MCP = process.env.MCP_LIVE_URL ?? "http://127.0.0.1:3100/mcp";
const ADMIN_EMAIL = "meiling.tan@oaktree.example";
const WORKSPACE_SLUG = "oaktree";

async function main(): Promise<boolean> {
  // A plain lookup of the Admin's id and the dev workspace id by email and slug (no writes).
  const user = await db.user.findFirst({ where: { email: ADMIN_EMAIL }, select: { id: true } });
  const workspace = await db.workspace.findFirst({ where: { slug: WORKSPACE_SLUG }, select: { id: true } });
  if (!user || !workspace) throw new Error("Seeded Admin or dev workspace not found.");
  const ctx = await ctxForMembership(user.id, workspace.id);
  if (!ctx) throw new Error("The Admin has no active membership in the dev workspace.");
  const scopes = MCP_TOOL_CATALOGUE.filter((tool) => tool.kind === "read" || tool.name === "create_task_proposal").map((tool) => tool.name);
  const made = await createAgentToken(ctx, { name: "Live check (temporary)", scopes, expiresInDays: 30 });
  let proposalId: string | null = null;
  let ok = true;
  const check = (label: string, pass: boolean, detail: string) => {
    console.log((pass ? "PASS " : "FAIL ") + label + " " + detail);
    if (!pass) ok = false;
  };
  try {
    const init = await mcpLivePost(URL_MCP, made.token, 1, "initialize", {
      protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "oakportal-live-check", version: "1.0.0" },
    });
    check("initialize", init.status === 200, "status " + init.status + " server " + (init.body.result?.serverInfo?.name ?? "?"));
    const list = await mcpLivePost(URL_MCP, made.token, 2, "tools/list", {});
    const names = (list.body.result?.tools ?? []).map((tool) => tool.name).sort();
    const missing = scopes.filter((name) => !names.includes(name));
    // A running build older than the code lists fewer tools; that is reported, not a failure.
    check("tools/list", list.status === 200 && names.includes("search_companies") && names.every((name) => scopes.includes(name)), "status " + list.status + " tools " + names.join(","));
    if (missing.length > 0) console.log("NOTE the running build does not have these tools yet (rebuild needed): " + missing.join(","));
    const read = await mcpLivePost(URL_MCP, made.token, 3, "tools/call", { name: "search_companies", arguments: { search: "Kopi", limit: 3 } });
    check("search_companies", read.status === 200 && !read.body.result?.isError, "status " + read.status + " isError " + String(read.body.result?.isError ?? false));
    const prop = await mcpLivePost(URL_MCP, made.token, 4, "tools/call", { name: "create_task_proposal", arguments: { title: "MCP live check (reject me)" } });
    const text = prop.body.result?.content?.[0]?.text ?? "{}";
    proposalId = (JSON.parse(text) as { proposalId?: string | null }).proposalId ?? null;
    check("create_task_proposal", prop.status === 200 && !prop.body.result?.isError && proposalId !== null, "status " + prop.status + " proposed " + String(proposalId !== null));
  } catch (err) {
    ok = false;
    console.log("FAIL error " + (err instanceof Error ? err.message : "unknown"));
  } finally {
    await revokeAgentToken(ctx, { tokenId: made.id });
    console.log("token revoked");
    if (proposalId) await rejectProposal(ctx, { proposalId }).then(() => console.log("test proposal rejected"), () => console.log("test proposal left pending"));
  }
  return ok;
}

main()
  .then((ok) => db.$disconnect().then(() => process.exit(ok ? 0 : 1)))
  .catch((err) => {
    console.log("FAIL " + (err instanceof Error ? err.message : "unknown"));
    process.exit(1);
  });
