// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { createTemplate } from "@/server/templates/create-template";
import { asOldConversion } from "../helpers/as-old-conversion";
import { convertSample } from "../helpers/convert-sample";
import { resolutionWordFile } from "../helpers/resolution-word-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { markOldConversion } from "./helpers/mark-old-conversion";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const DATED = "Dated this 23 day of December, 2026";
const WRONG = "Dated this 23 Dec 2026 day of 23 Dec 2026, 23 Dec 2026";
const words = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,.])/g, "$1");
let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let word: TiptapNode;
let templates: { old: string; native: string; unknown: string };

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("old-drafts");
  await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name: "ZZ UX TEST Director" } });
  word = stampLetter((await convertSample(await resolutionWordFile())).doc, "now");
  const template = async (name: string) => (await createTemplate(t.ctx, { name: "ZZ UX TEST " + name, category: "RESOLUTION", pageSize: "A4", contentJson: word })).value.id;
  templates = { old: await template("Old conversion"), native: await template("Written here"), unknown: await template("Converter not kept") };
  await markOldConversion(templates.old);
  await markOldConversion(templates.unknown, null);
  await db.documentTemplate.updateMany({ where: { id: { in: Object.values(templates) } }, data: { compositionType: "RESOLUTION" } });
}, 120_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

type Shape = { how: "list" | "preset" | "hashes"; dates: boolean; resolutions: boolean; spread: boolean; live: boolean; from: "old" | "unknown" };
const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });

// A draft as an older Oakportal stored it. how: its resolutions chosen one by one, from the preset the template has, or typed with "##" before there was a list of them.
async function oldDraft(shape: Shape): Promise<string> {
  const templateId = templates[shape.from];
  await db.documentTemplate.update({ where: { id: templateId }, data: { resolutionPreset: shape.how === "preset" ? (t.preset as unknown as Prisma.InputJsonObject) : Prisma.DbNull } });
  const list: ResolutionList = { subject: "", items: [{ id: "one", kind: "CUSTOM", heading: "ZZ OPENING", body: "RESOLVED that ZZ." }, { id: "two", kind: "PARTIAL", heading: "ZZ OFFICE", partialId: t.office.id }] };
  const values = { "resolution.date": "2026-12-23", "custom.bankName": "ZZ Bank", "custom.newOffice": "1 ZZ Road" };
  // spread: the answers that went to every document of the batch were kept with each of them.
  const own = { ...(shape.how === "list" ? { resolutions: list } : {}), ...(shape.spread ? { masterValues: values } : {}) };
  const { batchId, items } = await startGenerationBatch(t.ctx, {
    templateIds: [templateId], companyIds: [t.company.id], fillDefaults: true,
    masterValues: { ...(shape.spread ? {} : values), ...(shape.how === "hashes" ? { "resolution.items": "## ZZ FIRST\nRESOLVED that one.\n\n## ZZ SECOND\nRESOLVED that two." } : {}) },
    own: { [t.company.id]: { [templateId]: own } },
  });
  const { documentId, itemId } = items[0]!;
  await generateBatchItem(t.ctx, { batchId, itemId });
  const made = await row(documentId);
  const now = made.contentJson as unknown as TiptapNode;
  const part = (node: TiptapNode, yes: boolean, isIt: boolean) => (isIt === yes ? asOldConversion(node) : node);
  const isResolution = (node: TiptapNode) => /^res\d*-/.test(String(node.attrs?.id ?? ""));
  const contentJson: TiptapNode = { ...now, content: now.content!.map((node) => part(part(node, shape.resolutions, isResolution(node) || !shape.resolutions), shape.dates, !isResolution(node) || !shape.dates)) };
  await db.generatedDocument.update({ where: { id: documentId }, data: { contentJson: contentJson as unknown as Prisma.InputJsonObject, content: made.content.replace(/<p[^>]*>Dated this[\s\S]*?<\/p>/, (line) => (shape.dates ? "<p>" + WRONG + "</p>" : line)), ...(shape.live ? {} : { liveState: Prisma.DbNull, contentJson: Prisma.DbNull }) } });
  return documentId;
}

// Opens it and saves it as it opened.
async function saveAsOpened(documentId: string) {
  const opened = await getEditableDocument(t.ctx, { documentId });
  if (opened.live) await saveLiveDocument(t.ctx, { documentId, revision: opened.revision, contentJson: opened.live.doc, liveState: opened.live.state });
  else await updateDocumentContent(t.ctx, { documentId, revision: opened.revision, html: opened.html });
  return opened;
}

const shapes: fc.Arbitrary<Shape> = fc.record({ how: fc.constantFrom("list", "preset", "hashes"), dates: fc.boolean(), resolutions: fc.boolean(), spread: fc.boolean(), live: fc.oneof({ weight: 4, arbitrary: fc.constant(true) }, fc.constant(false)), from: fc.constantFrom("old", "unknown") });

describe("a draft an older Oakportal stored (integration)", () => {
  // Regressions: an old draft with old-style resolutions could not be saved; one nobody opened was finalised with the date whole three times.
  it("that opens can be saved unchanged and then finalised, and opens the same again", async () => {
    await fc.assert(
      fc.asyncProperty(shapes, async (shape) => {
        const documentId = await oldDraft(shape);
        const opened = await saveAsOpened(documentId);
        if (shape.live) expect(opened.repaired).toBe(shape.dates || shape.resolutions);
        const again = await getEditableDocument(t.ctx, { documentId });
        expect(again.repaired).toBe(false);
        expect(again.live).toEqual(opened.live && { ...again.live, state: opened.live.state });
        await finaliseGeneratedDocument(t.ctx, { documentId });
        const locked = await row(documentId);
        expect(locked.status).toBe("FINALIZED");
        if (shape.live || !shape.dates) expect(words(locked.content)).toContain(DATED);
        if (shape.live) expect(locked.content).not.toMatch(/georgia/i);
      }),
      { numRuns: 14, examples: [[{ how: "hashes", dates: true, resolutions: true, spread: false, live: true, from: "old" }], [{ how: "preset", dates: false, resolutions: true, spread: true, live: true, from: "unknown" }], [{ how: "list", dates: true, resolutions: false, spread: false, live: false, from: "old" }]] },
    );
  }, 240_000);

  it("that would print otherwise once opened is not finalised unseen, and a finalised one never changes", async () => {
    const documentId = await oldDraft({ how: "list", dates: true, resolutions: true, spread: false, live: true, from: "old" });
    const before = await row(documentId);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow(/^Open .* first\. /);
    expect(await row(documentId)).toEqual(before);
    await db.generatedDocument.update({ where: { id: documentId }, data: { status: "FINALIZED" } });
    const locked = await row(documentId);
    const opened = await getEditableDocument(t.ctx, { documentId });
    expect([opened.repaired, opened.live!.doc]).toEqual([false, before.contentJson]);
    expect(await row(documentId)).toEqual(locked);
  }, 60_000);

  it("of a template written here keeps its three whole dates, which are meant", async () => {
    const meant = asOldConversion(word);
    await db.documentTemplate.update({ where: { id: templates.native }, data: { contentJson: meant as unknown as Prisma.InputJsonObject } });
    const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [templates.native], companyIds: [t.company.id], masterValues: { "resolution.date": "2026-12-23" }, fillDefaults: true });
    await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
    const documentId = items[0]!.documentId;
    expect(words((await row(documentId)).content)).toContain(WRONG);
    expect((await getEditableDocument(t.ctx, { documentId })).repaired).toBe(false);
  }, 60_000);
});
