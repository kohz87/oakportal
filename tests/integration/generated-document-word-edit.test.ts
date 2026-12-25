import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { buildDocx } from "@/lib/templates/oak-doc/build-test-docx";
import { storeFile } from "@/lib/storage/store-file";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { saveWordDocumentContent } from "@/server/generation/save-word-document-content";
import { readEditorDocx } from "@/server/generation/read-editor-docx";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { handMadeWordFile } from "../helpers/hand-made-word-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { makeZipBytes } from "./helpers/make-zip-bytes";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: vi.fn() }));

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "UPDATE"],
];
const ORIGINAL = "the original file";
const EDIT_PDF = new Uint8Array([37, 80, 68, 70, 45, 69, 68, 73, 84]);
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

function wordBytes(text: string): Uint8Array {
  return makeZipBytes([
    ["[Content_Types].xml", "<Types/>"],
    ["word/document.xml", "<w:document><w:body><w:p><w:r><w:t>" + text + "</w:t></w:r></w:p></w:body></w:document>"],
  ]);
}

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "ZZ UX TEST Reviewer" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function oakDocDraft(t: Awaited<ReturnType<typeof tenant>>, status: "DRAFT" | "FINALIZED" = "DRAFT") {
  const docx = await storeFile(t.ctx, { name: "ZZ UX TEST Letter.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes: wordBytes("first") });
  const pdf = await storeFile(t.ctx, { name: "ZZ UX TEST Letter.pdf", mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) });
  return db.generatedDocument.create({
    data: {
      workspaceId: t.ws.id, title: "ZZ UX TEST Letter", content: "", status, createdById: t.user.id,
      contentJson: { oakDoc: { fileName: "ZZ UX TEST Letter.docx" } }, docxFileId: docx.id, pdfFileId: pdf.id,
    },
  });
}

describe("editing a Word document in the app", () => {
  beforeEach(() => {
    vi.mocked(convertDocxToPdf).mockReset();
    vi.mocked(convertDocxToPdf).mockResolvedValue({ kind: "pdf", bytes: EDIT_PDF });
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("saves the edit so the Word file and the PDF both show it", async () => {
    const t = await tenant("wd-edit-save");
    const doc = await oakDocDraft(t);
    const edit = wordBytes("edited in the app");
    const saved = await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: edit });
    expect(saved).toEqual({ documentId: doc.id, revision: doc.revision + 1, hasPdf: true });
    const docx = await readGeneratedDocx(t.ctx, { documentId: doc.id });
    expect(Buffer.from(docx.bytes).equals(Buffer.from(edit))).toBe(true);
    const pdf = await readGeneratedPdf(t.ctx, { documentId: doc.id });
    expect(Array.from(pdf.bytes)).toEqual(Array.from(EDIT_PDF));
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "DOCUMENT_CONTENT_EDITED", resourceId: doc.id } })).toBe(1);
  });

  it("serves the edit of an imported document, not the original, and keeps it a Word document", async () => {
    const t = await tenant("wd-edit-imported");
    const id = "zzimp" + uniqueSuffix().replace(/[^a-z0-9]/gi, "").toLowerCase();
    const key = t.ws.id + "/generated-documents/" + id + "/oakdoc/a.docx";
    const doc = await db.generatedDocument.create({
      data: {
        id, workspaceId: t.ws.id, title: "ZZ UX TEST Imported", content: "", status: "DRAFT", createdById: t.user.id,
        contentJson: { documentEngine: "OAKDOC", schemaVersion: 1 },
        metadata: { documentEngine: "OAKDOC", oakDocGenerated: { storageKey: key, sha256: sha(ORIGINAL), fileSize: ORIGINAL.length, fileName: "ZZ UX TEST.docx" } },
      },
    });
    await getStorageProvider().put(key, Buffer.from(ORIGINAL));
    expect((await getGeneratedDocument(t.ctx, { documentId: doc.id })).document.wordFile).toBe(true);
    // Before any edit the editor opens the imported original, which proves the record is readable.
    expect(Buffer.from(await readEditorDocx(t.ctx, { documentId: doc.id })).toString()).toBe(ORIGINAL);
    await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: wordBytes("imported then edited") });
    const docx = await readGeneratedDocx(t.ctx, { documentId: doc.id });
    expect(Buffer.from(docx.bytes).toString()).not.toBe(ORIGINAL);
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(isOakDocTemplate(after.contentJson)).toBe(true);
    expect(after.contentJson).not.toHaveProperty("documentEngine");
    // Opening the editor again shows the edit too, not the imported original.
    const reopened = await readEditorDocx(t.ctx, { documentId: doc.id });
    expect(Buffer.from(reopened).equals(Buffer.from(wordBytes("imported then edited")))).toBe(true);
  });

  it("refuses a stale revision, a finalised document, a file that is not a Word document, and an agent, changing nothing", async () => {
    const t = await tenant("wd-edit-refuse");
    const doc = await oakDocDraft(t);
    await expect(saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision + 5, bytes: wordBytes("x") })).rejects.toBeInstanceOf(ConflictError);
    await expect(saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: new Uint8Array([1, 2, 3]) })).rejects.toBeInstanceOf(ValidationError);
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, userId: null, roleId: null };
    await expect(saveWordDocumentContent(agent, { documentId: doc.id, revision: doc.revision, bytes: wordBytes("x") })).rejects.toThrow();
    const finalised = await oakDocDraft(t, "FINALIZED");
    await expect(saveWordDocumentContent(t.ctx, { documentId: finalised.id, revision: finalised.revision, bytes: wordBytes("x") })).rejects.toThrow();
    const unchanged = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(unchanged.revision).toBe(doc.revision);
  });

  it("refuses a Word file with a page embedded in it before anything is converted or stored", async () => {
    const t = await tenant("wd-edit-embedded");
    const doc = await oakDocDraft(t);
    const files = await db.storedFile.count({ where: { workspaceId: t.ws.id } });
    const bytes = await handMadeWordFile({ body: '<w:altChunk r:id="x1"/>', parts: { "word/a.html": "<html></html>" } });
    await expect(saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes })).rejects.toThrow("web page or another file embedded in it");
    expect(convertDocxToPdf).not.toHaveBeenCalled();
    expect(await db.storedFile.count({ where: { workspaceId: t.ws.id } })).toBe(files);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).revision).toBe(doc.revision);
  });

  it("clears the PDF when it cannot be made, so the old PDF is not served", async () => {
    const t = await tenant("wd-edit-unavailable");
    const doc = await oakDocDraft(t);
    vi.mocked(convertDocxToPdf).mockResolvedValueOnce({ kind: "unavailable" });
    const saved = await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: wordBytes("no pdf") });
    expect(saved.hasPdf).toBe(false);
    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(row.pdfFileId).toBeNull();
    await expect(readGeneratedPdf(t.ctx, { documentId: doc.id })).rejects.toThrow();
  });

  it("never serves the vault copy from before the unlock for a draft that has no PDF", async () => {
    const t = await tenant("wd-edit-vault", [...GRANTS, ["vault", "READ"]]);
    const doc = await oakDocDraft(t);
    const oldPdf = await storeFile(t.ctx, { name: "Filed.pdf", mimeType: "application/pdf", bytes: new Uint8Array([37, 80, 68, 70, 45, 49]) });
    const vault = await db.document.create({
      data: { workspaceId: t.ws.id, fileId: oldPdf.id, documentType: "OTHER", fileName: "Filed.pdf", originalFileName: "Filed.pdf" },
    });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { metadata: { vaultDocumentId: vault.id } } });
    vi.mocked(convertDocxToPdf).mockResolvedValueOnce({ kind: "unavailable" });
    await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: wordBytes("edited after unlock") });
    await expect(readGeneratedPdf(t.ctx, { documentId: doc.id })).rejects.toThrow();
  });

  it("gives the editor the Word file it saved", async () => {
    const t = await tenant("wd-edit-read");
    const doc = await oakDocDraft(t);
    const bytes = await readEditorDocx(t.ctx, { documentId: doc.id });
    expect(Buffer.from(bytes).equals(Buffer.from(wordBytes("first")))).toBe(true);
    const finalised = await oakDocDraft(t, "FINALIZED");
    await expect(readEditorDocx(t.ctx, { documentId: finalised.id })).rejects.toBeInstanceOf(ConflictError);
    const noRead = await tenant("wd-edit-read-none", [["generation", "UPDATE"]]);
    await expect(readEditorDocx(noRead.ctx, { documentId: doc.id })).rejects.toBeInstanceOf(PermissionError);
  });

  it("lets a draft with a missing field be finalised once the field is filled in the editor, and not before", async () => {
    const t = await tenant("wd-edit-missing", [...GRANTS, ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]]);
    const doc = await oakDocDraft(t);
    // The editor may leave Word's "showing placeholder" mark on a control it has filled.
    const control = (text: string) =>
      '<w:p><w:sdt><w:sdtPr><w:tag w:val="company.name"/><w:showingPlcHdr/></w:sdtPr><w:sdtContent><w:r><w:t>' + text + "</w:t></w:r></w:sdtContent></w:sdt></w:p>";
    const unfilled = await storeFile(t.ctx, { name: "ZZ UX TEST Letter.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes: await buildDocx({ body: control("[Company name]") }) });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { docxFileId: unfilled.id } });
    const template = await db.documentTemplate.create({ data: { workspaceId: t.ws.id, name: "ZZ UX TEST Template", content: "", placeholders: ["company.name"], createdById: t.user.id } });
    const batch = await db.documentGenerationBatch.create({ data: { workspaceId: t.ws.id, createdById: t.user.id } });
    const item = await db.documentGenerationBatchItem.create({
      data: {
        workspaceId: t.ws.id, batchId: batch.id, templateId: template.id, generatedDocumentId: doc.id, templateVersion: 1, displayOrder: 0,
        validationDiagnostics: { missing: ["company.name"], blank: ["shareholder.address"] },
      },
    });
    const untouched = await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: doc.revision, bytes: await buildDocx({ body: control("[Company name]") + "<w:p><w:r><w:t>More</w:t></w:r></w:p>" }) });
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: doc.id }, { queueSharePointFiling: false })).rejects.toThrow(/placeholder|missing/i);
    // The control is removed and its placeholder left as text: still missing, until a later save replaces that text.
    const unwrapped = await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: untouched.revision, bytes: await buildDocx({ body: "<w:p><w:r><w:t>[Company name]</w:t></w:r></w:p>" }) });
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: doc.id }, { queueSharePointFiling: false })).rejects.toThrow(/placeholder|missing/i);
    await saveWordDocumentContent(t.ctx, { documentId: doc.id, revision: unwrapped.revision, bytes: await buildDocx({ body: "<w:p><w:r><w:t>ZZ UX TEST Holdings</w:t></w:r></w:p>" }) });
    await finaliseGeneratedDocument(t.ctx, { documentId: doc.id }, { queueSharePointFiling: false });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("FINALIZED");
    // The fields printed blank are still on record.
    expect((await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: item.id } })).validationDiagnostics).toEqual({ missing: [], blank: ["shareholder.address"], placeholderText: {} });
  });
});
