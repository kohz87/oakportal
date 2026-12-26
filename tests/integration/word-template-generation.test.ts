import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createCompany } from "@/server/companies/create-company";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { listTemplates } from "@/server/templates/list-templates";
import { readWordTemplateDownload } from "@/server/templates/read-word-template-download";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { handMadeWordFile } from "../helpers/hand-made-word-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// LibreOffice is not needed to test generation: the converter is replaced, and each test says whether it is "installed".
const convert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: convert }));

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "CREATE"],
  ["generation", "UPDATE"],
  ["templates", "READ"],
  ["templates", "UPDATE"],
  ["companies", "READ"],
  ["companies", "CREATE"],
];
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

function control(tag: string): string {
  return '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + '}}</w:t></w:r></w:sdtContent></w:sdt>';
}

async function wordFile(tags: string[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + tags.map((tag) => "<w:p>" + control(tag) + "</w:p>").join("") + "</w:body></w:document>");
  return zip.generateAsync({ type: "uint8array" });
}

// Puts a Word file in storage and makes a template that points at it.
async function wordTemplate(workspaceId: string, userId: string, name: string, bytes: Uint8Array | null, tags: string[], key: string) {
  const sha256 = createHash("sha256").update(bytes ?? new Uint8Array([1])).digest("hex");
  if (bytes) await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256, fileName: name + ".docx", fileSize: bytes?.byteLength ?? 1, mimeType: MIME, fieldTags: tags, storageKey: key, schemaVersion: 1 };
  return db.documentTemplate.create({
    data: { workspaceId, name, content: '<p data-oakdoc-template="true">Word-format template.</p>', contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: userId },
  });
}

async function workspace(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "2026" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "k", name: "Kopi Lane Holdings Pte Ltd" });
  return { ws, user, ctx, company };
}

async function generate(label: string, tags: string[], masterValues: Record<string, string> = {}, bytes?: Uint8Array | null) {
  const { ws, user, ctx, company } = await workspace(label);
  const key = ws.id + "/templates/oakdoc/" + label + ".docx";
  const template = await wordTemplate(ws.id, user.id, "Board letter", bytes === undefined ? await wordFile(tags) : bytes, tags, key);
  const started = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues });
  const item = started.items[0];
  if (!item) throw new Error("no item");
  return { ctx, ws, user, template, key, batchId: started.batchId, itemId: item.itemId, documentId: item.documentId };
}

describe("generating from an Oakcloud Word template", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("stores a filled Word file as the document, Word-only when LibreOffice is not installed", async () => {
    convert.mockResolvedValue({ kind: "unavailable" });
    const { ctx, batchId, itemId, documentId } = await generate("wg-fill", ["company.name", "company.uen", "custom.venue", "selectedDirector.name"], { "custom.venue": "Boardroom 2" });
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.message).toBe("");
    expect(result.status).toBe("GENERATED");
    expect(result.missing).toEqual(["selectedDirector.name"]);
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.docxFileId).not.toBeNull();
    expect(doc.pdfFileId).toBeNull();
    expect(doc.content).toBe("");
    const stored = await readStoredFile(ctx, doc.docxFileId!);
    expect(stored.file.mimeType).toBe(MIME);
    const xml = await (await JSZip.loadAsync(stored.bytes)).file("word/document.xml")!.async("string");
    expect(xml).toContain("Kopi Lane Holdings Pte Ltd");
    expect(xml).toContain("Boardroom 2");
    expect(xml).toContain("{{selectedDirector.name}}");
    const view = (await getGeneratedDocument(ctx, { documentId })).document;
    expect(view.wordFile).toBe(true);
    expect(view.hasPdf).toBe(false);
    const download = await readGeneratedDocx(ctx, { documentId });
    expect(Buffer.from(download.bytes).equals(Buffer.from(stored.bytes))).toBe(true);
    const item = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { id: itemId } });
    // With the seal of what it was filled with, for when it is sent for signing.
    expect(item.validationDiagnostics).toEqual({ missing: ["selectedDirector.name"], blank: [], seal: expect.objectContaining({ words: expect.anything(), "value company.name": expect.anything() }) });
  });

  it("keeps the PDF too when LibreOffice makes one", async () => {
    convert.mockResolvedValue({ kind: "pdf", bytes: new TextEncoder().encode("%PDF-1.4 fake") });
    const { ctx, batchId, itemId, documentId } = await generate("wg-pdf", ["company.name"]);
    expect((await renderBatchItem(ctx, { batchId, itemId })).status).toBe("GENERATED");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.docxFileId).not.toBeNull();
    expect(doc.pdfFileId).not.toBeNull();
    expect((await getGeneratedDocument(ctx, { documentId })).document.hasPdf).toBe(true);
  });

  it("fails the item, storing nothing, when LibreOffice is installed but cannot convert", async () => {
    convert.mockRejectedValue(new Error("LibreOffice could not turn the Word file into a PDF."));
    const { ctx, batchId, itemId, documentId } = await generate("wg-fail", ["company.name"]);
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.docxFileId).toBeNull();
    expect(doc.pdfFileId).toBeNull();
  });

  it("does not let the text of a Word document be edited, and never rebuilds its Word file from text", async () => {
    convert.mockResolvedValue({ kind: "unavailable" });
    const { ctx, batchId, itemId, documentId } = await generate("wg-guard", ["company.name"]);
    await renderBatchItem(ctx, { batchId, itemId });
    await expect(updateDocumentContent(ctx, { documentId, html: "<p>Changed</p>", revision: 1 })).rejects.toThrow(/Word file/);
    await db.generatedDocument.update({ where: { id: documentId }, data: { docxFileId: null } });
    await expect(readGeneratedDocx(ctx, { documentId })).rejects.toThrow(/Word file for this document is missing/);
  });

  it("refuses with a plain message when the Word file is missing, at start and at render time", async () => {
    const { ctx, ws, user, batchId, itemId } = await generate("wg-missing", ["company.name"]);
    await getStorageProvider().remove(ws.id + "/templates/oakdoc/wg-missing.docx");
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toBe("The Word file for this template hasn't been imported yet. An administrator can upload it in Setup › Templates, or restore it in Setup › Backup.");
    const gone = await wordTemplate(ws.id, user.id, "Never imported", null, ["company.name"], ws.id + "/templates/oakdoc/nothing.docx");
    const company = await db.company.findFirstOrThrow({ where: { workspaceId: ws.id } });
    await expect(startGenerationBatch(ctx, { templateIds: [gone.id], companyIds: [company.id], masterValues: {} })).rejects.toBeInstanceOf(ValidationError);
    const sources = await listGenerationSources(ctx);
    expect(sources.templates.find((row) => row.id === gone.id)).toMatchObject({ wordTemplate: true, wordFileMissing: true });
  });

  it("treats a file that does not match its checksum as not imported", async () => {
    const { ctx, ws, batchId, itemId, template } = await generate("wg-sha", ["company.name"]);
    await getStorageProvider().put(ws.id + "/templates/oakdoc/wg-sha.docx", await wordFile(["company.uen"]));
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toBe("The Word file for this template doesn't match its record. An administrator can replace it in Setup › Templates.");
    const row = (await listTemplates(ctx, {})).find((item) => item.id === template.id);
    expect(row).toMatchObject({ wordTemplate: true, wordFileMissing: true, wordFileState: "mismatch" });
    const company = await db.company.findFirstOrThrow({ where: { workspaceId: ws.id } });
    await expect(startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: {} })).rejects.toThrow("doesn't match its record");
  });

  it("offers the template's custom fields as questions, and unblocks a Word template whose file is in place", async () => {
    const { ctx, template } = await generate("wg-lists", ["company.name", "custom.venue"]);
    const row = (await listGenerationSources(ctx)).templates.find((item) => item.id === template.id);
    expect(row).toMatchObject({ wordTemplate: true, wordFileMissing: false, placeholderKeys: ["custom.venue"] });
    expect((await listTemplates(ctx, {})).find((item) => item.id === template.id)).toMatchObject({ wordFileMissing: false });
  });

  it("fails an item whose Word file holds parts Oakportal cannot fill, in plain words", async () => {
    await expect(generate("wg-partial", ["company.name", "oakdoc.partial:abc"])).rejects.toThrow("Needs: other Word sections");
    // A file whose field list hides the partial (the list leaves partials out) is still caught when it is filled.
    const { ctx, ws, batchId, itemId, template } = await generate("wg-partial2", ["company.name"]);
    const zip = new JSZip();
    zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + control("oakdoc.partial:abc") + "</w:body></w:document>");
    const bytes = await zip.generateAsync({ type: "uint8array" });
    await getStorageProvider().put(ws.id + "/templates/oakdoc/wg-partial2.docx", bytes);
    const oakDoc = { ...(template.contentJson as { oakDoc: object }).oakDoc, sha256: createHash("sha256").update(bytes).digest("hex") };
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: { oakDoc, oakDocPartials: [] } } });
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toBe("This Word template uses other Word sections, which Oakportal can't fill in yet.");
  });
});

describe("what a Word template needs, kept with its file", () => {
  it("reads it from a template made before it was kept, once, and saves the answer", async () => {
    const { ctx, ws, user } = await workspace("wn-backfill");
    const bytes = await wordFile(["company.name", "oakdoc.partial:abc", "item.fee"]);
    const template = await wordTemplate(ws.id, user.id, "Old import", bytes, ["company.name", "item.fee"], ws.id + "/templates/oakdoc/old-import.docx");
    const row = (await listTemplates(ctx, {})).find((item) => item.id === template.id);
    expect(row?.wordNeeds).toEqual(["other Word sections"]);
    const saved = (await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).contentJson as { oakDoc: { unsupportedTags: string[] } };
    expect(saved.oakDoc.unsupportedTags).toEqual(["oakdoc.partial:abc"]);
  });

  it("uses the kept tags for the lists, the wizard and the start of a batch, and never says Ready wrongly", async () => {
    const { ctx, ws, user, company } = await workspace("wn-lists");
    const template = await wordTemplate(ws.id, user.id, "Kept needs", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/kept.docx");
    const json = template.contentJson as { oakDoc: object };
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: { ...json, oakDoc: { ...json.oakDoc, unsupportedTags: ["oakdoc.partial:abc"] } } } });
    expect((await listTemplates(ctx, {})).find((item) => item.id === template.id)?.wordNeeds).toEqual(["other Word sections"]);
    expect((await listGenerationSources(ctx)).templates.find((item) => item.id === template.id)?.wordNeeds).toEqual(["other Word sections"]);
    await expect(startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: {} })).rejects.toThrow("Needs: other Word sections");
    // An engagement letter's agreement slots are not "needs": agreements can use it, and the wizard sends people to New agreement.
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: { ...json, oakDoc: { ...json.oakDoc, unsupportedTags: ["agreement.feeTable"] } } } });
    expect((await listTemplates(ctx, {})).find((item) => item.id === template.id)?.wordNeeds).toEqual([]);
    expect((await listGenerationSources(ctx)).templates.find((item) => item.id === template.id)?.wordNeeds).toEqual(["an agreement (use New agreement)"]);
  });
});

describe("generating a Word document again", () => {
  it("keeps the Word file and PDF of the earlier generation for its version", async () => {
    convert.mockReset();
    convert.mockImplementation(async () => ({ kind: "pdf", bytes: new TextEncoder().encode("%PDF-1.4 " + Math.random()) }));
    const { ctx, ws, batchId, itemId, documentId } = await generate("wg-again", ["company.name"]);
    await renderBatchItem(ctx, { batchId, itemId });
    const first = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    await renderBatchItem(ctx, { batchId, itemId });
    const second = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(second.pdfFileId).not.toBe(first.pdfFileId);
    const kept = await db.generatedDocumentVersion.findMany({ where: { documentId }, orderBy: { number: "asc" } });
    expect(kept.map((row) => [row.number, row.reason, row.docxFileId, row.pdfFileId])).toEqual([[1, "made", first.docxFileId, first.pdfFileId], [2, "remade", second.docxFileId, second.pdfFileId]]);
    expect(await db.storedFile.count({ where: { workspaceId: ws.id } })).toBe(4);
    convert.mockReset();
  });
});

describe("saving a generated Word document", () => {
  it("removes the files it stored when the document changed meanwhile", async () => {
    convert.mockReset();
    const { ctx, ws, batchId, itemId, documentId } = await generate("wg-conflict", ["company.name"]);
    convert.mockImplementationOnce(async () => {
      await db.generatedDocument.update({ where: { id: documentId }, data: { status: "FINALIZED" } });
      return { kind: "pdf", bytes: new TextEncoder().encode("%PDF-1.4 fake") };
    });
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(await db.storedFile.count({ where: { workspaceId: ws.id } })).toBe(0);
  });
});

describe("replacing and downloading a template's Word file", () => {
  it("replaces the file, works out its checksum, size and fields itself, and audits it", async () => {
    const { ctx, ws, user } = await workspace("wr-replace");
    const template = await wordTemplate(ws.id, user.id, "Old letter", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/old.docx");
    const bytes = await wordFile(["company.uen", "oakdoc.partial:x"]);
    const done = await replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "New letter.docx", bytes });
    expect(done).toEqual({ version: template.version + 1, fieldCount: 1, unsupported: ["other Word sections"] });
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    const oakDoc = (after.contentJson as { oakDoc: Record<string, unknown> }).oakDoc;
    expect(oakDoc).toMatchObject({ fileName: "New letter.docx", fileSize: bytes.byteLength, sha256: createHash("sha256").update(bytes).digest("hex"), fieldTags: ["company.uen"], unsupportedTags: ["oakdoc.partial:x"] });
    expect(await db.storedFile.count({ where: { workspaceId: ws.id, storageKey: oakDoc.storageKey as string } })).toBe(1);
    expect(oakDoc.storageKey).not.toBe(ws.id + "/templates/oakdoc/old.docx");
    expect(after.version).toBe(template.version + 1);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "TEMPLATE_WORD_FILE_REPLACED", resourceId: template.id } })).toBe(1);
    const download = await readWordTemplateDownload(ctx, template.id);
    expect(download.name).toBe("New letter.docx");
    expect(Buffer.from(download.bytes).equals(Buffer.from(bytes))).toBe(true);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "TEMPLATE_WORD_FILE_DOWNLOADED" } })).toBe(1);
  });

  it("refuses a zip bomb before unpacking it, and keeps the old file", async () => {
    const { ctx, ws, user } = await workspace("wr-bomb");
    const template = await wordTemplate(ws.id, user.id, "Letter", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/bomb.docx");
    const before = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    const zip = new JSZip();
    zip.file("word/document.xml", Buffer.alloc(25 * 1024 * 1024, 97));
    const bomb = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "bomb.docx", bytes: bomb })).rejects.toThrow("too large or too complex");
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).contentJson).toEqual(before.contentJson);
    expect(await db.storedFile.count({ where: { workspaceId: ws.id } })).toBe(0);
  });

  it("refuses a file with a page embedded in it, with what to do, and keeps the old file", async () => {
    const { ctx, ws, user } = await workspace("wr-embedded");
    const template = await wordTemplate(ws.id, user.id, "Letter", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/embedded.docx");
    const bytes = await handMadeWordFile({ body: '<w:altChunk r:id="x1"/>', parts: { "word/a.html": "<html></html>" } });
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "embedded.docx", bytes })).rejects.toThrow("Open it in Word, save it there, and use the saved file.");
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).contentJson).toEqual(template.contentJson);
    expect(await db.storedFile.count({ where: { workspaceId: ws.id } })).toBe(0);
  });

  it("says a too deeply nested file is too complex to read, not that it is not a Word document", async () => {
    const { ctx, ws, user } = await workspace("wr-deep");
    const template = await wordTemplate(ws.id, user.id, "Letter", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/deep.docx");
    const zip = new JSZip();
    zip.file("word/document.xml", "<w:document " + NS + "><w:body>" + "<w:r>".repeat(1500) + "</w:r>".repeat(1500) + "</w:body></w:document>");
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "deep.docx", bytes: await zip.generateAsync({ type: "uint8array" }) })).rejects.toThrow("This Word file is too complex to read.");
  });

  it("restores a template whose file was never imported", async () => {
    const { ctx, ws, user } = await workspace("wr-restore");
    const template = await wordTemplate(ws.id, user.id, "Lost letter", null, [], ws.id + "/templates/oakdoc/lost.docx");
    await expect(readWordTemplateDownload(ctx, template.id)).rejects.toThrow(/hasn't been imported yet/);
    await replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "Lost letter.docx", bytes: await wordFile(["company.name"]) });
    expect((await listTemplates(ctx, {})).find((row) => row.id === template.id)?.wordFileMissing).toBe(false);
  });

  it("rejects a file that is not a Word document, and refuses agents and people without the right", async () => {
    const { ctx, ws, user } = await workspace("wr-guards");
    const template = await wordTemplate(ws.id, user.id, "Letter", await wordFile(["company.name"]), ["company.name"], ws.id + "/templates/oakdoc/guards.docx");
    const before = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    const bad = new TextEncoder().encode("not a zip");
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "x.docx", bytes: bad })).rejects.toBeInstanceOf(ValidationError);
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "x.pdf", bytes: await wordFile([]) })).rejects.toBeInstanceOf(ValidationError);
    await expect(replaceWordTemplateFile(ctx, { templateId: template.id, fileName: "x.docx", bytes: new Uint8Array() })).rejects.toBeInstanceOf(ValidationError);
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const };
    await expect(replaceWordTemplateFile(agent, { templateId: template.id, fileName: "x.docx", bytes: await wordFile([]) })).rejects.toBeInstanceOf(PermissionError);
    const readOnly = await makeRole(ws.id, [["templates", "READ"]]);
    const other = await makeUser({ name: "Read Only" });
    await makeMembership(other.id, ws.id, readOnly.id);
    await expect(replaceWordTemplateFile(personCtx(other.id, ws.id, readOnly.id), { templateId: template.id, fileName: "x.docx", bytes: await wordFile([]) })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).contentJson).toEqual(before.contentJson);
  });
});
