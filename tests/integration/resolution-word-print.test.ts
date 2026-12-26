// @vitest-environment node
import "./load-test-env";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { convertSample } from "../helpers/convert-sample";
import { resolutionWordFile } from "../helpers/resolution-word-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// What the first converters wrote: the date whole three times, and resolutions in Oakportal's own letters with a number without its full stop.
function asBefore(node: TiptapNode, resolution = false): TiptapNode {
  const isIt = resolution || node.attrs?.repeat === "resolutions";
  const { marks = [], ...rest } = node;
  const kept = marks.filter((mark) => mark.type !== "textStyle" && !(mark.type === "fieldLook" && mark.attrs?.date));
  const { numberStop: _stop, ...attrs } = (node.attrs ?? {}) as Record<string, unknown>;
  const letters = (size: string) => ({ type: "textStyle", attrs: { fontFamily: "georgia", fontSize: size } });
  const content = node.content?.map((child) => {
    const old = asBefore(child, isIt);
    return isIt && child.type === "text" ? { ...old, marks: [...(old.marks ?? []), letters(node.type === "heading" ? "12pt" : "11pt")] } : old;
  });
  return { ...rest, ...(node.attrs ? { attrs } : {}), ...(kept.length > 0 ? { marks: kept } : {}), ...(content ? { content } : {}) };
}

async function setup(label: string, before: boolean) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const { doc } = await convertSample(await resolutionWordFile());
  const stored = stampLetter(before ? asBefore(doc) : doc, "now");
  await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: stored as unknown as Prisma.InputJsonObject } });
  const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: { "resolution.date": "2026-12-23" }, fillDefaults: true });
  const documentId = items[0]!.documentId;
  await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
  const row = () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  const word = async () => (await JSZip.loadAsync(await renderDocumentDocx(t.ctx, await row()))).file("word/document.xml")!.async("string");
  return { ...t, documentId, row, word };
}
const paragraphs = (xml: string) => xml.match(/<w:p[ >].*?<\/w:p>/g) ?? [];

describe("a resolution of a Word template (integration)", () => {
  // Regressions: "Dated this 23 Dec 2026 day of 23 Dec 2026, 23 Dec 2026"; resolution headings in another font and larger than the text.
  it.each([["converted now", false], ["converted before, as it is read today", true]])("prints as the Word file does, in the PDF and in Word: %s", async (_name, before) => {
    const { row, word } = await setup("res-print-" + before, before);
    const { content } = await row();
    const xml = await word();
    const at = (words: string) => ({ html: content.split("\n").find((line) => line.includes(words))!, word: paragraphs(xml).find((one) => one.replace(/<[^>]+>/g, "").includes(words))! });
    const dated = at("Dated this");
    expect(dated.html.replace(/<[^>]+>/g, "")).toBe("Dated this 23 day of December, 2026");
    expect(dated.word.replace(/<[^>]+>/g, "")).toBe("Dated this 23 day of December, 2026");
    // The heading, its number with it: the page's font, as large as the text.
    const heading = at("OPENING OF BANK ACCOUNT");
    expect(heading.html).toMatch(/^<h3 style="[^"]*font-size:10pt/);
    expect(heading.html.replace(/<[^>]+>/g, "")).toContain("1.");
    expect(content + xml).not.toMatch(/georgia/i);
    expect([...new Set(heading.word.match(/<w:sz w:val="\d+"/g))]).toEqual(['<w:sz w:val="20"']);
    // The line under the title and the space after it, and the page to sign on.
    const title = at("RESOLUTIONS IN WRITING");
    expect(title.html).toContain("margin-bottom:12pt;border-bottom:0.75pt solid #000;padding-bottom:4pt");
    expect(title.word).toMatch(/<w:bottom w:val="single"[^>]*w:sz="6" w:space="4"\/>.*<w:spacing w:after="240"\/>/);
    expect(dated.html).toContain("break-before:page");
    expect(dated.word).toContain("<w:pageBreakBefore/>");
  }, 60_000);

  it("a draft made with the mistake opens without it and is saved so; a finalised one stays as it was", async () => {
    const t = await setup("res-draft", false);
    const { contentJson } = await t.row();
    const wrong = JSON.parse(JSON.stringify(contentJson), (_key, value) => (Array.isArray(value) && value.some((one) => one?.type === "fieldLook" && one.attrs?.date) ? value.filter((one) => one.type !== "fieldLook") : value));
    await db.generatedDocument.update({ where: { id: t.documentId }, data: { contentJson: wrong } });
    const opened = await getEditableDocument(t.ctx, { documentId: t.documentId });
    expect(opened.repaired).toBe(true);
    const { doc, state } = opened.live as LiveDocument;
    await saveLiveDocument(t.ctx, { documentId: t.documentId, revision: opened.revision, contentJson: doc, liveState: state });
    expect((await t.row()).content.replace(/<[^>]+>/g, "")).toContain("Dated this 23 day of December, 2026");
    expect((await getEditableDocument(t.ctx, { documentId: t.documentId })).repaired).toBe(false);
    await db.generatedDocument.update({ where: { id: t.documentId }, data: { contentJson: wrong, status: "FINALIZED" } });
    const locked = await getEditableDocument(t.ctx, { documentId: t.documentId });
    expect(locked.repaired).toBe(false);
    expect(locked.live!.doc).toEqual((await t.row()).contentJson);
  }, 60_000);
});
