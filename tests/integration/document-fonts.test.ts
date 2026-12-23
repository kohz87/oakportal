import "./load-test-env";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { compareDocumentVersions } from "@/server/generation/versions/compare-document-versions";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { composeTemplate } from "@/server/templates/compose/compose-template";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])) }));

const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["partials", "READ"]];
const PAGE = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 } as const;
const TIMES = "font-family:Liberation Serif,Times New Roman,serif;font-size:10.5pt";
const text = (page: unknown) => ({ type: "doc", attrs: { page }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ" }] }] });

describe("the fonts of stored templates and documents", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async () => {
    const user = await makeVaultUser("letter", GRANTS);
    created.push(user.workspaceId);
    return user;
  };

  it("an edited document keeps the font of its page and of its words, in its Word file and its history too", async () => {
    const user = await person();
    const doc = await db.generatedDocument.create({ data: { workspaceId: user.workspaceId, title: "ZZ UX TEST", content: wrapDocumentHtml("<p>ZZ words</p>", PAGE), createdById: user.userId } });
    const opened = await getEditableDocument(user.ctx, { documentId: doc.id });
    expect(opened.letter).toEqual(PAGE);
    await updateDocumentContent(user.ctx, { documentId: doc.id, revision: opened.revision, html: '<p><span style="' + TIMES + '">ZZ words</span></p><p style="font-family:Comic Sans MS"><span style="font-size:3em">ZZ odd</span></p>' });
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(pageFontOf(content)).toEqual(PAGE);
    expect(content).toContain('<p style="' + TIMES + '"><span style="' + TIMES + '">ZZ words</span></p>');
    expect(content).not.toMatch(/Comic|3em/);
    const zip = await JSZip.loadAsync((await readGeneratedDocx(user.ctx, { documentId: doc.id })).bytes);
    expect(await zip.file("word/document.xml")!.async("string")).toContain('w:ascii="Times New Roman"');
    expect(await zip.file("word/styles.xml")!.async("string")).toContain('w:ascii="Arial"');
    const compared = await compareDocumentVersions(user.ctx, doc.id, 1, 2);
    expect([compared.letter, compared.changes]).toEqual([PAGE, []]);
    // Only the look of the first paragraph changed; that is a change too.
    expect(compared.rows!.map((row) => row.kind)[0]).not.toBe("same");
  });

  it("a template is stored with its font, refused with another, and one made from its sections has it", async () => {
    const user = await person();
    const make = async (page: unknown) => (await createTemplate(user.ctx, { name: "ZZ UX TEST " + JSON.stringify(page).length, category: "OTHER", pageSize: "A4", contentJson: text(page) })).value.id;
    const id = await make(PAGE);
    const read = async (templateId: string) => pageLetterOf((await db.documentTemplate.findUniqueOrThrow({ where: { id: templateId } })).contentJson);
    expect(await read(id)).toEqual(PAGE);
    await expect(make({ ...PAGE, font: "comic" })).rejects.toBeInstanceOf(ValidationError);
    const plain = await make(null);
    const compose = async (...ids: string[]) => read((await composeTemplate(user.ctx, { name: "ZZ from " + ids.length + ids[0], picks: ids.map((templateId) => ({ templateId, version: 1, piece: 0, mode: "own" })), answers: [] })).id);
    expect(await compose(id, plain)).toEqual(PAGE);
    expect(await compose(plain, id)).toBeNull();
  });
});
