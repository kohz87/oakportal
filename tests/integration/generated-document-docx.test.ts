import "./load-test-env";
import JSZip from "jszip";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { writeRenderedItem } from "@/server/generation/write-rendered-item";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];

const BODY =
  "<h2>Directors' Resolutions</h2><p>Kopi Lane Holdings approves the <strong>annual accounts</strong>.</p>" +
  "<ul><li>First</li><li>Second</li></ul><table><tbody><tr><td>Mei Ling Tan</td><td>Director</td></tr></tbody></table>";

async function tenant(label: string, grants: [string, PermissionAction][] = [["generation", "READ"], ["generation", "UPDATE"]]) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const doc = await db.generatedDocument.create({
    data: { workspaceId: ws.id, title: "Resolutions_Kopi Lane Holdings", content: wrapDocumentHtml(BODY), status: "DRAFT", createdById: user.id },
  });
  return { ws, user, ctx, doc };
}

describe("generated document Word download", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("builds a valid Word file once, stores it, serves it again and audits each download", async () => {
    const { ctx, doc } = await tenant("docx-basic");
    const first = await readGeneratedDocx(ctx, { documentId: doc.id });
    expect(first.name).toMatch(/\.docx$/);
    const zip = await JSZip.loadAsync(first.bytes);
    const xml = (await zip.file("word/document.xml")?.async("string")) ?? "";
    expect(xml).toContain("Directors&apos; Resolutions");
    expect(xml).toContain('w:val="Heading2"');
    expect(xml).toContain("<w:tbl>");
    expect(xml).toContain("<w:numPr>");
    expect(xml).toMatch(/<w:b\/>/);
    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(stored.docxFileId).not.toBeNull();
    const second = await readGeneratedDocx(ctx, { documentId: doc.id });
    expect(Buffer.from(second.bytes).equals(Buffer.from(first.bytes))).toBe(true);
    expect(await db.storedFile.count({ where: { workspaceId: ctx.workspaceId, name: { endsWith: ".docx" } } })).toBe(1);
    const audits = await db.auditLog.findMany({ where: { workspaceId: ctx.workspaceId, action: "DOCUMENT_DOCX_DOWNLOADED", resourceId: doc.id } });
    expect(audits).toHaveLength(2);
  });

  it("clears the Word file when the item is generated again, deletes the old one, and the next download rebuilds", async () => {
    const { ctx, doc } = await tenant("docx-regenerate");
    const first = await readGeneratedDocx(ctx, { documentId: doc.id });
    const before = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(before.docxFileId).not.toBeNull();
    const pdf = await storeFile(ctx, { name: "Resolutions.pdf", mimeType: "application/pdf", bytes: new Uint8Array([37, 80, 68, 70]) });
    await writeRenderedItem(ctx, {
      batchId: "none", itemId: "none", documentId: doc.id, title: doc.title, template: { name: "ZZ UX TEST Resolutions", pageSize: "A4" }, data: {} as never, missing: [], blank: [], contentJson: null, pdfFileId: pdf.id, signAnchors: [],
      html: wrapDocumentHtml("<p>Harbourline Logistics approves the revised accounts.</p>"),
    });
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.docxFileId).toBeNull();
    expect(await db.storedFile.count({ where: { id: before.docxFileId ?? "" } })).toBe(0);
    const second = await readGeneratedDocx(ctx, { documentId: doc.id });
    const xml = (await (await JSZip.loadAsync(second.bytes)).file("word/document.xml")?.async("string")) ?? "";
    expect(xml).toContain("Harbourline Logistics");
    expect(Buffer.from(second.bytes).equals(Buffer.from(first.bytes))).toBe(false);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).docxFileId).not.toBeNull();
  });

  it("refuses a person without generation read", async () => {
    const { ctx, doc } = await tenant("docx-perm", [["companies", "READ"]]);
    await expect(readGeneratedDocx(ctx, { documentId: doc.id })).rejects.toBeInstanceOf(PermissionError);
  });

  it("does not give a document of another workspace", async () => {
    const one = await tenant("docx-scope-a");
    const two = await tenant("docx-scope-b");
    await expect(readGeneratedDocx(two.ctx, { documentId: one.doc.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("does not give a deleted document", async () => {
    const { ctx, doc } = await tenant("docx-deleted");
    await db.generatedDocument.update({ where: { id: doc.id }, data: { deletedAt: new Date() } });
    await expect(readGeneratedDocx(ctx, { documentId: doc.id })).rejects.toBeInstanceOf(NotFoundError);
  });
});
