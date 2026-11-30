import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { findCatalogueTool } from "@/lib/mcp/find-catalogue-tool";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import type { McpToolHandler } from "@/server/mcp/mcp-tool-types";
import { MCP_TOOL_HANDLERS } from "@/server/mcp/tools/registry";
import { prepareEnvelopeTool } from "@/server/mcp/tools/prepare-envelope";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { storeFile } from "@/lib/storage/store-file";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";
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
  await db.mcpToolSetting.createMany({
    data: ["send_client_email", "generate_document", "prepare_envelope"].map((toolName) => ({ workspaceId, toolName, enabled: true })),
  });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("runMcpTool ctx", () => {
  it.each([
    ["send_client_email", "send_client_email"],
    ["generate_document", "generate_document"],
    ["prepare_envelope", "prepare_envelope"],
    ["list_service_catalogue", undefined],
    ["list_templates", undefined],
    ["create_company_proposal", undefined],
    ["add_service_proposal", undefined],
    ["send_envelope_proposal", undefined],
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
    expect(acts.length).toBe(8);
    for (const tool of acts) expect(Object.keys(tool.inputShape), tool.name).toContain("idempotencyKey");
  });
});

// One act tool's grant must not open another act tool's guards: a prepare_envelope run carrying generate_document's act is refused.
describe("cross-tool act", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let storageDir = "";

  beforeAll(async () => {
    storageDir = await mkdtemp(join(tmpdir(), "oakportal-act-cross-"));
    process.env.STORAGE_PATH = storageDir;
    process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
    staff = await makeVaultUser("act-cross", [...SIGNING_GRANTS, ["vault", "READ"], ["contacts", "READ"]]);
  });

  afterAll(async () => {
    await deleteTestWorkspace(db, staff.workspaceId);
    await rm(storageDir, { recursive: true, force: true });
  });

  it("refuses prepare_envelope under generate_document's act at createEnvelopeDraft", async () => {
    const stored = await storeFile(staff.ctx, { name: "Minutes.pdf", mimeType: "application/pdf", bytes: await makePdfBytes(["Made-up minutes"]) });
    const doc = await db.document.create({
      data: {
        workspaceId: staff.workspaceId, companyId: staff.company.id, fileId: stored.id, category: "CONTRACTS",
        documentType: "Minutes", fileName: "Minutes.pdf", originalFileName: "Minutes.pdf", uploadedById: staff.userId,
      },
    });
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopi.example", isPrimary: true } });
    const wrong: Ctx = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score", agentAct: "generate_document" };
    const args = { companyId: staff.company.id, documents: [{ kind: "vault", id: doc.id }], signerContactIds: [contact.id] };
    await expect(prepareEnvelopeTool.run(wrong, args)).rejects.toThrow(/Agents cannot create envelopes/);
    expect(await db.esigningEnvelope.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
    // The right act passes the same guard.
    const right: Ctx = { ...wrong, agentAct: "prepare_envelope" };
    await expect(prepareEnvelopeTool.run(right, args)).resolves.toMatchObject({ status: "DRAFT" });
  });
});
