import "./load-test-env";
import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { Prisma, type PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { setField } from "@/lib/live-doc/set-field";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { compareDocumentVersions } from "@/server/generation/versions/compare-document-versions";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { makeLiveExample } from "../helpers/make-live-example";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])) }));

const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "UPDATE"], ["companies", "READ"]];
const sized = (text: string, fontSize: string): TiptapNode => ({ type: "text", text, marks: [{ type: "textStyle", attrs: { color: null, fontSize } }] });
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content });
// What the code from before fonts printed for these two paragraphs. Never to be changed to fit new code.
const PRINTED = '<p>ZZ half</p>\n<p><span style="font-size:8pt">ZZ small</span></p>';
const schema = getSchema(buildEditorExtensions({ live: { made: null, onField: () => undefined } }));
// As the editor of today sends a text: with a place for a font in every mark.
const throughEditor = (live: LiveDocument): LiveDocument => ({ ...live, doc: { type: "doc", content: (ProseNode.fromJSON(schema, live.doc).toJSON() as TiptapNode).content } });

describe("a stored document from before there were fonts", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  async function store(body: string, live?: LiveDocument) {
    const user = await makeVaultUser("older", GRANTS);
    created.push(user.workspaceId);
    const json = live ? { contentJson: live.doc as unknown as Prisma.InputJsonObject, liveState: live.state as unknown as Prisma.InputJsonObject } : {};
    const { id } = await db.generatedDocument.create({ data: { workspaceId: user.workspaceId, title: "ZZ UX TEST", content: wrapDocumentHtml(body, "gelasio", "kept"), ...json, createdById: user.userId } });
    return { ...user, documentId: id, read: () => db.generatedDocument.findUniqueOrThrow({ where: { id } }), audit: async () => (await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, resourceId: id, action: "DOCUMENT_CONTENT_EDITED" }, orderBy: { at: "desc" } })) };
  }

  it("a live one keeps its half sizes unprinted and its paragraphs as they were, whatever else is saved, and restored", async () => {
    const plain = makeLiveExample({ type: "doc", content: [para({ type: "text", text: "ZZ" }), para({ type: "text", text: "ZZ" }), para({ type: "text", text: "ZZ of {{note}}" })] }, { note: "one" });
    const old = JSON.parse(JSON.stringify({ ...plain, doc: { ...plain.doc, content: [para(sized("ZZ half", "10.5pt")), para(sized("ZZ small", "8pt")), plain.doc.content![2]!] } })) as LiveDocument;
    const t = await store(PRINTED + "\n<p>ZZ of one</p>", old);
    const { content: before } = await t.read();
    expect(before).not.toContain("oak-letter");

    const opened = await getEditableDocument(t.ctx, { documentId: t.documentId });
    const at = { source: "person" as const, sourceNote: null, idKey: null, at: "2026-12-23T00:00:00.000Z", byId: t.userId };
    const valued = { ...throughEditor(opened.live!), state: setField(opened.live!.state, { key: "note", person: null }, { value: "two", ...at }) };
    await saveLiveDocument(t.ctx, { documentId: t.documentId, revision: opened.revision, contentJson: valued.doc, liveState: valued.state });
    expect((await t.read()).content).toBe(before.replace("ZZ of one", "ZZ of two"));
    // Only a value changed: the log must not say that the text did.
    expect((await t.audit()).after).toMatchObject({ text: false, fields: ["note"] });

    const again = await getEditableDocument(t.ctx, { documentId: t.documentId });
    const next = throughEditor(again.live!);
    next.doc.content!.push(para({ type: "text", text: "ZZ added" }));
    await saveLiveDocument(t.ctx, { documentId: t.documentId, revision: again.revision, contentJson: next.doc, liveState: next.state });
    expect((await t.read()).content).toBe(before.replace("<p>ZZ of one</p>", "<p>ZZ of two</p>\n<p>ZZ added</p>"));
    const { rows } = await compareDocumentVersions(t.ctx, t.documentId, 1, 3);
    expect(rows!.slice(0, 2).map((row) => row.kind)).toEqual(["same", "same"]);

    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 1, seenVersion: 3 });
    expect((await t.read()).content).toBe(before);
  });

  it("one edited as HTML keeps every paragraph nobody touched, in its page, its history and its Word file", async () => {
    const body = '<p><span style="font-size:8pt">ZZ small</span></p><ol><li><p><span style="font-size:14px">ZZ item</span></p></li></ol>';
    const t = await store(body + "<p>ZZ end</p>");
    const { content: before } = await t.read();
    const { revision } = await getEditableDocument(t.ctx, { documentId: t.documentId });
    await updateDocumentContent(t.ctx, { documentId: t.documentId, revision, html: body + "<p>ZZ end, edited</p>" });
    expect((await t.read()).content).toBe(before.replace("ZZ end", "ZZ end, edited"));
    const { rows } = await compareDocumentVersions(t.ctx, t.documentId, 1, 2);
    expect(rows!.map((row) => row.kind)).toEqual(["same", "same", expect.not.stringMatching(/^same$/)]);
    const word = await (await JSZip.loadAsync((await readGeneratedDocx(t.ctx, { documentId: t.documentId })).bytes)).file("word/document.xml")!.async("string");
    // The number of the item has the size of the page, as it had: no size on the paragraph itself.
    expect(word).toContain("ZZ item");
    expect(word).not.toMatch(/<w:pPr>(?:(?!<\/w:pPr>).)*<w:sz /);
  });
});
