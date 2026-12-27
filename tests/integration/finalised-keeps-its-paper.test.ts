import "./load-test-env";
import JSZip from "jszip";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { storeFile } from "@/lib/storage/store-file";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readSourceDocument } from "@/server/esigning/public/read-source-document";
import { ensureGeneratedPdf } from "@/server/generation/ensure-generated-pdf";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { makeLiveExample } from "../helpers/make-live-example";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "UPDATE"], ["esigning", "READ"], ["vault", "CREATE"], ["vault", "READ"]];
const NAMES = ["ZZ Ang", "ZZ Tan"];
// A table for each director: printed before as two tables, now as one (INVARIANTS.md 306).
const table: TiptapNode = { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [{ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: "{{director.name}}" }] }] }] }] };
const template: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("s0", "ZZ people", "on"), repeat: "directors" }, content: [table] }] };
const BEFORE = NAMES.map((name) => '<table class="tpl-table"><tbody><tr><td><p>' + name + "</p></td></tr></tbody></table>").join("\n");

describe("a finalised document whose text would print otherwise today", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it.each([["finalised", false], ["finalised and sent for signing", true]])("keeps its stored PDF, its text and its Word file: %s", async (_how, isSent) => {
    const ws = await makeWorkspace("zz-paper");
    created.push(ws.id);
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "ZZ UX TEST Maker" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const live = makeLiveExample(template, { "repeat.directors": NAMES.map((name, at) => ({ key: "officer:" + at, values: { "director.name": name } })) });
    expect(renderLiveHtml(live).match(/<table/g)).toHaveLength(1);

    const bytes = new TextEncoder().encode("%PDF-1.4 ZZ as it was printed then");
    const file = await storeFile(ctx, { name: "ZZ.pdf", mimeType: "application/pdf", bytes });
    const { id: documentId } = await db.generatedDocument.create({ data: { workspaceId: ws.id, createdById: user.id, title: "ZZ UX TEST Resolutions", status: "DRAFT", content: wrapDocumentHtml(BEFORE), contentJson: live.doc as object, liveState: live.state as object, pdfFileId: file.id } });
    await finaliseGeneratedDocument(ctx, { documentId });
    const row = () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    const final = await row();
    expect(final).toMatchObject({ status: "FINALIZED", pdfFileId: file.id, content: wrapDocumentHtml(BEFORE) });
    const envelope = isSent ? await db.esigningEnvelope.create({ data: { workspaceId: ws.id, createdById: user.id, title: "ZZ UX TEST", status: "IN_PROGRESS", certificateId: "zz-" + documentId } }) : null;
    const sent = envelope && (await db.esigningEnvelopeDocument.create({ data: { workspaceId: ws.id, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: documentId, fileName: "ZZ.pdf", originalHash: file.sha256, pageCount: 1, sortOrder: 0, fileSize: bytes.length } }));

    await getGeneratedDocument(ctx, { documentId });
    await getEditableDocument(ctx, { documentId });
    await ensureGeneratedPdf(ctx, documentId);
    expect(Array.from((await readGeneratedPdf(ctx, { documentId })).bytes)).toEqual(Array.from(bytes));
    if (sent) expect(Array.from(await readSourceDocument(ctx, sent))).toEqual(Array.from(bytes));
    // Its Word file, made at the first download, comes from the stored text.
    const word = await (await JSZip.loadAsync((await readGeneratedDocx(ctx, { documentId })).bytes)).file("word/document.xml")!.async("string");
    expect(word.match(/<w:tbl>/g)).toHaveLength(2);
    const { docxFileId, ...after } = await row();
    expect(docxFileId).not.toBeNull();
    expect({ ...after, docxFileId: null }).toEqual(final);
  });
});
