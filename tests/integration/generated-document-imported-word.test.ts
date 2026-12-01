import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "UPDATE"]];
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const MISSING = "The Word file for this document is missing. An administrator can restore Word files in Setup › Backup.";
const REAL = "the real file";

async function importedDocument(label: string, record: (key: string) => Record<string, unknown>) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const doc = await db.generatedDocument.create({
    data: { workspaceId: ws.id, title: "Resolutions_Kopi Lane Holdings", content: wrapDocumentHtml("<p>Text kept in the record</p>"), contentJson: { documentEngine: "OAKDOC", schemaVersion: 1 }, status: "DRAFT", createdById: user.id },
  });
  const key = ws.id + "/generated-documents/" + doc.id + "/oakdoc/a.docx";
  await db.generatedDocument.update({ where: { id: doc.id }, data: { metadata: { documentEngine: "OAKDOC", oakDocGenerated: record(key) as object } } });
  const put = (text: string, at = key) => getStorageProvider().put(at, Buffer.from(text));
  return { ctx, doc, key, put };
}
const good = (key: string) => ({ storageKey: key, sha256: sha(REAL), fileSize: Buffer.byteLength(REAL), fileName: "Resolutions.docx" });

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
});

describe("the Word file an Oakcloud generated document was imported with", () => {
  it("is refused before the restore, served after it, and never rebuilt from the saved text or kept as a new file", async () => {
    const { ctx, doc, put } = await importedDocument("iw-flow", good);
    await expect(readGeneratedDocx(ctx, { documentId: doc.id })).rejects.toThrow(new NotFoundError(MISSING).message);
    expect(await db.storedFile.count({ where: { workspaceId: ctx.workspaceId } })).toBe(0);
    await put(REAL);
    const out = await readGeneratedDocx(ctx, { documentId: doc.id });
    expect(Buffer.from(out.bytes).toString()).toBe(REAL);
    expect(out.name).toMatch(/\.docx$/);
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.docxFileId).toBeNull();
    expect(await db.storedFile.count({ where: { workspaceId: ctx.workspaceId } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: ctx.workspaceId, action: "DOCUMENT_DOCX_DOWNLOADED", resourceId: doc.id } })).toBe(1);
  });

  it("is served ahead of a Word file saved earlier from the text", async () => {
    const { ctx, doc, put } = await importedDocument("iw-ahead", good);
    await put(REAL);
    const old = await storeFile(ctx, { name: "old.docx", mimeType: "application/octet-stream", bytes: new TextEncoder().encode("old rebuilt file") });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { docxFileId: old.id } });
    expect(Buffer.from((await readGeneratedDocx(ctx, { documentId: doc.id })).bytes).toString()).toBe(REAL);
  });

  it("is refused when it is not the recorded file, or the record points outside the document's folder, even if bytes are there", async () => {
    const wrong = await importedDocument("iw-wrong", (key) => ({ storageKey: key, sha256: sha("something else"), fileSize: 14 }));
    await wrong.put(REAL);
    await expect(readGeneratedDocx(wrong.ctx, { documentId: wrong.doc.id })).rejects.toThrow(MISSING);
    const outside = await importedDocument("iw-outside", () => ({ storageKey: "other/places/a.docx", sha256: sha(REAL), fileSize: Buffer.byteLength(REAL) }));
    await outside.put(REAL, "other/places/a.docx");
    await expect(readGeneratedDocx(outside.ctx, { documentId: outside.doc.id })).rejects.toThrow(MISSING);
  });

  it("stops being served once the text is edited: the edit's own Word file is then the document", async () => {
    const { ctx, doc, put } = await importedDocument("iw-edit", good);
    await put(REAL);
    await updateDocumentContent(ctx, { documentId: doc.id, html: "<p>Edited text</p>", revision: doc.revision });
    const out = await readGeneratedDocx(ctx, { documentId: doc.id });
    expect(Buffer.from(out.bytes).toString()).not.toBe(REAL);
    expect(out.bytes.byteLength).toBeGreaterThan(100);
  });
});
