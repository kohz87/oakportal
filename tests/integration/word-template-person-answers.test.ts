import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createCompany } from "@/server/companies/create-company";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { loadPersonQuestions } from "@/server/generation/person-answers/load-person-questions";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { listTemplatesTool } from "@/server/mcp/tools/list-templates";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["companies", "CREATE"]];
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const field = (tag: string) => '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const BODY =
  '<w:sdt><w:sdtPr><w:tag w:val="repeat.directors"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent><w:p>' +
  field("director.name") + "<w:r><w:t> transfers </w:t></w:r>" + field("item.shares") + "<w:r><w:t> shares</w:t></w:r></w:p></w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
const DEFINITION = { key: "item.shares", fieldKind: "personField", repeaterTag: "repeat.directors", label: "Shares transferred", type: "number", required: true };

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "2026" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "k", name: "Kopi Lane Holdings Pte Ltd" });
  await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: company.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true } });
  await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: company.id, role: "DIRECTOR", name: "Ravi Menon", isCurrent: true } });
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + BODY + "</w:body></w:document>");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const key = ws.id + "/templates/oakdoc/" + label + ".docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "T.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags: ["director.name", "item.shares"], storageKey: key, schemaVersion: 1 };
  const template = await db.documentTemplate.create({
    data: { workspaceId: ws.id, name: "Word " + label, content: "<p>x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [{ key: "item.shares" }, DEFINITION], category: "LETTER", createdById: user.id },
  });
  return { ws, ctx, company, template };
}

async function generate(t: Awaited<ReturnType<typeof setup>>, personAnswers: Record<string, Record<string, Record<string, Record<string, string>>>>) {
  const started = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: {}, personAnswers });
  const item = started.items[0]!;
  const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
  const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
  const xml = doc.docxFileId ? await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId)).bytes)).file("word/document.xml")!.async("string") : "";
  return { result, xml, itemId: item.itemId };
}

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
});

describe("per-person answers for a Word template", () => {
  it("asks about each director of each chosen company, named by the template, and is not a shared question", async () => {
    const t = await setup("pa-ask");
    const sections = await loadPersonQuestions(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id] });
    expect(sections).toHaveLength(1);
    expect(sections[0]).toMatchObject({ section: "repeat.directors", label: "Directors", fields: [{ key: "shares", label: "Shares transferred", type: "number", required: true }] });
    expect(sections[0]?.companies).toHaveLength(1);
    expect(sections[0]?.companies[0]).toMatchObject({ companyId: t.company.id, companyName: "Kopi Lane Holdings Pte Ltd", officers: [{ name: "Mei Ling Tan", roles: ["Director"] }, { name: "Ravi Menon", roles: ["Director"] }], shareholders: [] });
    expect(sections[0]?.companies[0]?.officers[0]?.key).toMatch(/^officer:/);
    const source = (await listGenerationSources(t.ctx)).templates.find((item) => item.id === t.template.id);
    expect(source).toMatchObject({ wordNeeds: [], placeholderKeys: [] });
  });

  it("prints each person's own answer in their copy, and keeps the answers with the batch item", async () => {
    const t = await setup("pa-print");
    const { result, xml, itemId } = await generate(t, { [t.company.id]: { "repeat.directors": { "mei ling tan": { shares: "1500" }, "ravi menon": { shares: "2500" } } } });
    expect(result.status).toBe("GENERATED");
    const text = xml.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
    expect(text).toContain("Mei Ling Tan| transfers |1,500| shares");
    expect(text).toContain("Ravi Menon| transfers |2,500| shares");
    expect(result.missing).toEqual([]);
    const saved = await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: itemId } });
    expect((saved.configuration as { personAnswers: unknown }).personAnswers).toEqual({ "repeat.directors": { "mei ling tan": { shares: "1500" }, "ravi menon": { shares: "2500" } } });
  });

  it("lists only the people who were ticked", async () => {
    const t = await setup("pa-tick");
    const { result, xml } = await generate(t, { [t.company.id]: { "repeat.directors": { "ravi menon": { "@include": "yes", shares: "40" }, "mei ling tan": { shares: "99" } } } });
    expect(result.status).toBe("GENERATED");
    const text = xml.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
    expect(text).toContain("Ravi Menon| transfers |40| shares");
    expect(text).not.toContain("Mei Ling Tan");
  });

  it("refuses to make the document while a required answer is missing, and says which", async () => {
    const t = await setup("pa-missing");
    const { result } = await generate(t, { [t.company.id]: { "repeat.directors": { "mei ling tan": { shares: "10" } } } });
    expect(result.status).toBe("FAILED");
    expect(result.message).toBe("Some answers about people need fixing before this document can be made. Missing for Ravi Menon (Directors): Shares transferred.");
  });

  it("keeps one company's answers away from another's batch item", async () => {
    const t = await setup("pa-scope");
    const { result, xml } = await generate(t, { "someone-else": { "repeat.directors": { "mei ling tan": { shares: "99" }, "ravi menon": { shares: "99" } } } });
    expect(result.status).toBe("FAILED");
    expect(xml).toBe("");
  });

  it("is not offered to agents, and an agent is refused it before anything is started", async () => {
    const t = await setup("pa-agent");
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Desk helper (agent)" };
    await db.mcpToolSetting.createMany({ data: [{ workspaceId: t.ws.id, toolName: "list_templates", enabled: true }, { workspaceId: t.ws.id, toolName: "generate_document", enabled: true }] });
    const listed = await runMcpTool({ ctx: agent, tool: listTemplatesTool, args: {}, scopes: ["list_templates"], tokenId: "token-pa-agent-1" });
    expect(JSON.stringify(listed.content)).not.toContain(t.template.id);
    expect(JSON.stringify(listed.content)).not.toContain("item.shares");
    const refused = await runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: t.template.id, companyId: t.company.id, answers: {} }, scopes: ["generate_document"], tokenId: "token-pa-agent-2" });
    expect(refused.isError).toBe(true);
    expect(JSON.stringify(refused.content)).toContain("asks for answers about each person");
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id } })).toBe(0);
  });
});
