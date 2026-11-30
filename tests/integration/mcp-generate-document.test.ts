import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { listTemplatesTool } from "@/server/mcp/tools/list-templates";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])) }));

// The agent-callable document tools run through the real runner. Only the draft is made: no vault file, envelope or mail.
const GRANTS: [string, "CREATE" | "READ" | "UPDATE"][] = [
  ["templates", "READ"],
  ["generation", "CREATE"],
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["companies", "READ"],
];
const PLACEHOLDERS = [{ type: "field", key: "meeting.date" }, { type: "field", key: "director.name" }, { type: "field", key: "director.nric" }];
const CONTENT_JSON = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Board resolution" }] }] };
const ANSWERS = { "meeting.date": "2026-11-30", "director.name": "Mei Ling Tan" };

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let storageDir: string;
let templateId: string;
let inactiveTemplateId: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-gen-doc-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("agent-gen-doc", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
  await db.mcpToolSetting.create({ data: { workspaceId: staff.workspaceId, toolName: "generate_document", enabled: true } });
  const template = await db.documentTemplate.create({
    data: { workspaceId: staff.workspaceId, name: "Board resolution", content: "<p>Board resolution</p>", contentJson: CONTENT_JSON, placeholders: PLACEHOLDERS, category: "RESOLUTION", createdById: staff.userId },
  });
  templateId = template.id;
  const inactive = await db.documentTemplate.create({
    data: { workspaceId: staff.workspaceId, name: "Old notice", content: "<p>Old</p>", contentJson: CONTENT_JSON, placeholders: [], isActive: false, createdById: staff.userId },
  });
  inactiveTemplateId = inactive.id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

function call(args: Record<string, unknown>, tokenId = "token-gen-doc") {
  return runMcpTool({ ctx: agent, tool: generateDocumentTool, args, scopes: ["generate_document"], tokenId });
}

async function draftCount(): Promise<number> {
  return db.generatedDocument.count({ where: { workspaceId: staff.workspaceId, templateId } });
}

describe("generate_document as an agent", () => {
  it("makes one draft with a PDF, audits it, and sends nothing", async () => {
    const result = await call({ templateId, companyId: staff.company.id, answers: ANSWERS });
    expect(result.isError).toBeFalsy();
    expect(JSON.stringify(result.content)).toContain("finalises it");
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, templateId } });
    expect(doc).toMatchObject({ status: "DRAFT", companyId: staff.company.id });
    expect(doc.pdfFileId).not.toBeNull();
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_GENERATED", resourceId: doc.id } })).toBe(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
    expect(await db.document.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
  });

  it("refuses an ID-number answer and creates nothing", async () => {
    const before = await draftCount();
    const result = await call({ templateId, companyId: staff.company.id, answers: { ...ANSWERS, "director.nric": "S0000000A" } });
    expect(result.isError).toBe(true);
    expect(await draftCount()).toBe(before);
  });

  it("refuses an NRIC-shaped value under an ordinary key", async () => {
    const before = await draftCount();
    const result = await call({ templateId, companyId: staff.company.id, answers: { ...ANSWERS, "director.name": "Signed as S0000000A" } });
    expect(result.isError).toBe(true);
    expect(await draftCount()).toBe(before);
  });

  it("refuses a key the template does not ask for", async () => {
    const before = await draftCount();
    const result = await call({ templateId, companyId: staff.company.id, answers: { "company.name": "Kopi Lane" } });
    expect(result.isError).toBe(true);
    expect(await draftCount()).toBe(before);
  });

  it("refuses an inactive template", async () => {
    const result = await call({ templateId: inactiveTemplateId, companyId: staff.company.id, answers: {} });
    expect(result.isError).toBe(true);
    expect(await db.generatedDocument.count({ where: { templateId: inactiveTemplateId } })).toBe(0);
  });

  it("replays one idempotency key as one document", async () => {
    const before = await draftCount();
    const args = { templateId, companyId: staff.company.id, answers: ANSWERS, idempotencyKey: "gen-doc-key-0001" };
    await call(args, "token-replay");
    await call(args, "token-replay");
    expect(await draftCount()).toBe(before + 1);
  });
});

describe("list_templates as an agent", () => {
  it("marks ID-number fields personOnly and leaves out company fields", async () => {
    const result = await runMcpTool({ ctx: agent, tool: listTemplatesTool, args: {}, scopes: ["list_templates"], tokenId: "token-list" });
    expect(result.isError).toBeFalsy();
    // The tool's text is JSON inside the MCP text block, so read the block rather than the whole wrapped content.
    const text = (result.content as { text: string }[]).map((block) => block.text).join("");
    expect(text).toContain("director.nric");
    expect(text).toContain('"personOnly":true');
    expect(text).not.toContain("Old notice");
    expect(text).not.toContain("company.");
  });
});
