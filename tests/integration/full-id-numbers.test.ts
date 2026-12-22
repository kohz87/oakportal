// @vitest-environment node
import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createCompany } from "@/server/companies/create-company";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

// Made-up numbers only. None is a real person's.
const DIRECTOR_ID = "S1234567D";
const HOLDER_ID = "T7654321Z";
const CONTACT_ID = "S9999999A";
const NUMBERS = [DIRECTOR_ID, HOLDER_ID, CONTACT_ID];
const ACTION = "GENERATION_ID_NUMBERS_INCLUDED";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["companies", "CREATE"], ["contacts", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"]];
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';

const created: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
});

const idFields = (encrypted: string, number: string) => ({ idNumberEncrypted: encrypted, idNumberPrefix: number.slice(0, 1), idNumberLast4: number.slice(-4), identificationType: "NRIC" as const });

async function setup(label: string, directorSecret?: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Preparer" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "2026" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "k", name: "ZZ UX TEST Holdings Pte Ltd" });
  await db.companyOfficer.create({
    data: { workspaceId: ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ UX TEST Director", isCurrent: true, ...idFields(directorSecret ?? encryptText(DIRECTOR_ID), DIRECTOR_ID) },
  });
  await db.companyShareholder.create({
    data: { workspaceId: ws.id, companyId: company.id, name: "ZZ UX TEST Holder", numberOfShares: BigInt(10), isCurrent: true, ...idFields(encryptText(HOLDER_ID), HOLDER_ID) },
  });
  const contact = await db.contact.create({ data: { workspaceId: ws.id, contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Applicant", ...idFields(encryptText(CONTACT_ID), CONTACT_ID) } });
  return { ws, user, ctx, company, contact };
}
type Tenant = Awaited<ReturnType<typeof setup>>;

async function appTemplate(t: Tenant, name: string) {
  const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const lines = ["{{#each officers as officer}}", "{{officer.name}} {{officer.idNumber}}", "{{/each}}"];
  return db.documentTemplate.create({
    data: { workspaceId: t.ws.id, name, content: lines.map((line) => "<p>" + line + "</p>").join(""), contentJson: { type: "doc", content: lines.map(paragraph) }, placeholders: [], createdById: t.user.id },
  });
}

const control = (tag: string) => '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const section = (tag: string, inner: string) =>
  '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent><w:p>' +
  inner + "</w:p></w:sdtContent></w:sdt></w:sdtContent></w:sdt>";

async function wordTemplate(t: Tenant) {
  const body =
    section("repeat.directors", control("director.name") + control("director.identificationNumber")) +
    section("repeat.shareholders", control("shareholder.name") + control("shareholder.identificationNumber")) +
    section("repeat.contacts.applicant", control("contact.name") + control("contact.identificationNumber")) +
    "<w:p>" + control("selectedDirector.name") + control("selectedDirector.identificationNumber") + "</w:p>";
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const key = t.ws.id + "/templates/oakdoc/ids.docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "IDs.docx", fileSize: bytes.byteLength, storageKey: key, schemaVersion: 1 };
  return db.documentTemplate.create({
    data: { workspaceId: t.ws.id, name: "ZZ UX TEST Word IDs", content: "<p>x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], category: "LETTER", createdById: t.user.id },
  });
}

const entries = (workspaceId: string) => db.auditLog.findMany({ where: { workspaceId, action: ACTION } });

// Everything stored beside the document, which must never hold a full number.
async function storedOutsideDocument(workspaceId: string) {
  const [audit, items, documents, batches] = await Promise.all([
    db.auditLog.findMany({ where: { workspaceId } }),
    db.documentGenerationBatchItem.findMany({ where: { workspaceId } }),
    db.generatedDocument.findMany({ where: { workspaceId }, select: { placeholderData: true, metadata: true, title: true } }),
    db.documentGenerationBatch.findMany({ where: { workspaceId } }),
  ]);
  return JSON.stringify({ audit, items, documents, batches }, (_key, value) => (typeof value === "bigint" ? String(value) : value));
}

describe("full ID numbers in generated documents (integration)", () => {
  it("prints them in an app-made document, stores only masked ones, and writes one entry for a two-document run", async () => {
    const t = await setup("ids-app");
    const templates = [await appTemplate(t, "ZZ UX TEST One"), await appTemplate(t, "ZZ UX TEST Two")];
    const started = await startGenerationBatch(t.ctx, { templateIds: templates.map((row) => row.id), companyIds: [t.company.id], masterValues: {} });
    for (const item of started.items) {
      const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
      expect(result.status).toBe("GENERATED");
      expect(JSON.stringify(result)).not.toContain(DIRECTOR_ID);
      const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
      expect(document.content).toContain(DIRECTOR_ID);
    }
    const [entry, ...more] = await entries(t.ws.id);
    expect(more).toEqual([]);
    expect(entry?.resourceId).toBe(started.batchId);
    expect(entry?.after).toEqual({ fields: ["officer.idNumber"], count: 1 });
    const stored = await storedOutsideDocument(t.ws.id);
    for (const number of NUMBERS) expect(stored).not.toContain(number);

    // Saving one prints them again, which is a new entry.
    const { live, revision } = await getEditableDocument(t.ctx, { documentId: started.items[0]!.documentId });
    await saveLiveDocument(t.ctx, { documentId: started.items[0]!.documentId, revision, contentJson: live!.doc, liveState: live!.state });
    expect(await entries(t.ws.id)).toHaveLength(2);
  });

  it("prints them in a Word document for the people it lists, picked contacts included", async () => {
    const t = await setup("ids-word");
    const template = await wordTemplate(t);
    const officer = await db.companyOfficer.findFirstOrThrow({ where: { workspaceId: t.ws.id } });
    const started = await startGenerationBatch(t.ctx, {
      templateIds: [template.id],
      companyIds: [t.company.id],
      masterValues: {},
      people: { [t.company.id]: { "repeat.directors": ["officer:" + officer.id], "repeat.contacts.applicant": ["contact:" + t.contact.id], selectedDirector: ["officer:" + officer.id] } },
    });
    const item = started.items[0]!;
    const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(result).toMatchObject({ status: "GENERATED", missing: [] });
    const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
    const zip = await JSZip.loadAsync((await readStoredFile(t.ctx, document.docxFileId!)).bytes);
    const xml = await zip.file("word/document.xml")!.async("string");
    for (const number of NUMBERS) expect(xml).toContain(number);
    const [entry, ...more] = await entries(t.ws.id);
    expect(more).toEqual([]);
    expect(entry?.after).toMatchObject({ count: 3 });
    const stored = await storedOutsideDocument(t.ws.id);
    for (const number of NUMBERS) expect(stored).not.toContain(number);
  });

  it("keeps them masked for an agent, with no entry", async () => {
    const t = await setup("ids-agent");
    const template = await appTemplate(t, "ZZ UX TEST Agent");
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "ZZ UX TEST helper (agent)" };
    await db.mcpToolSetting.createMany({ data: [{ workspaceId: t.ws.id, toolName: "generate_document", enabled: true }] });
    const made = await runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: template.id, companyId: t.company.id, answers: {} }, scopes: ["generate_document"], tokenId: "token-zz-ids-1" });
    expect(made.isError).not.toBe(true);
    const document = await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: t.ws.id } });
    expect(document.content).toContain("S••••567D");
    expect(document.content).not.toContain(DIRECTOR_ID);
    expect(await entries(t.ws.id)).toEqual([]);
  });

  it("fails the document, never printing a masked number, when a number cannot be read", async () => {
    const damaged = encryptText(DIRECTOR_ID).slice(0, -4) + "AAAA";
    const t = await setup("ids-damaged", damaged);
    const template = await appTemplate(t, "ZZ UX TEST Damaged");
    const started = await startGenerationBatch(t.ctx, { templateIds: [template.id], companyIds: [t.company.id], masterValues: {} });
    const item = started.items[0]!;
    const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toBe("An ID number could not be read. Check it on the person's record, then generate again.");
    const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
    expect(document.content).toBe("");
  });

  it("masks them in the page text the vault keeps for a finalised document", async () => {
    const t = await setup("ids-vault");
    const template = await appTemplate(t, "ZZ UX TEST Vault");
    const started = await startGenerationBatch(t.ctx, { templateIds: [template.id], companyIds: [t.company.id], masterValues: {} });
    const item = started.items[0]!;
    await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
    const { vaultDocumentId } = await finaliseGeneratedDocument(t.ctx, { documentId: item.documentId });
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: vaultDocumentId } });
    const pages = await db.documentPage.findMany({ where: { processingDocumentId: processing.id } });
    const text = pages.map((page) => page.text ?? "").join("\n");
    expect(text).toContain("ZZ UX TEST Director");
    expect(text).toContain("S••••567D");
    expect(text).not.toContain(DIRECTOR_ID);
  });

  it("masks a passport number printed without a label in the vault's page text", async () => {
    const t = await setup("ids-passport");
    const passport = "K87654321";
    await db.companyOfficer.updateMany({ where: { workspaceId: t.ws.id }, data: { ...idFields(encryptText(passport), passport), identificationType: "PASSPORT" } });
    const template = await appTemplate(t, "ZZ UX TEST Passport");
    const started = await startGenerationBatch(t.ctx, { templateIds: [template.id], companyIds: [t.company.id], masterValues: {} });
    const item = started.items[0]!;
    await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } })).content).toContain(passport);
    const { vaultDocumentId } = await finaliseGeneratedDocument(t.ctx, { documentId: item.documentId });
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: vaultDocumentId } });
    const pages = await db.documentPage.findMany({ where: { processingDocumentId: processing.id } });
    const text = pages.map((page) => page.text ?? "").join("\n");
    expect(text).toContain("ZZ UX TEST Director");
    expect(text).toContain("K\u2022\u2022\u2022\u20224321");
    expect(text).not.toContain(passport);
  });
}, 120_000);
