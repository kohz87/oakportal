// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addLiveSections } from "@/lib/live-doc/sections/add-live-sections";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { orderWithAdded } from "@/lib/live-doc/sections/order-with-added";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { pickLiveSections } from "@/server/generation/live/sections/pick-live-sections";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { createTemplate } from "@/server/templates/create-template";
import { readPdfPages } from "@/server/vault/read-pdf-pages";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("added-above-signatures");
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const sign: TiptapNode = { type: "oakSignature", attrs: { role: "director", fields: ["signature", "name", "date"] } };
const own = (id: string): AddedSection => ({ id, own: { name: "ZZ " + id, category: "RESOLUTION", wording: "ZZWORDS" + id.slice(5) + ".", use: "on" } });
const inOrder = (text: string, words: string[]) => {
  const at = words.map((word) => text.lastIndexOf(word));
  expect(at).not.toContain(-1);
  expect(at).toEqual([...at].sort((a, b) => a - b));
};

// Regression: a resolution added to a template whose signature blocks come last was printed under them.
describe.skipIf(!existsSync(chromePath()))("a numbered section added to a document that ends with its signature blocks (integration)", () => {
  it.each([
    ["in sections", [section("open", { use: "required" }, line("ZZOPEN of {{company.name}}.")), section("signs", { use: "required" }, line("ZZDATED"), sign, line("ZZAFTER"))], ["ZZOPEN", "ZZWORDSa", "ZZWORDSb", "ZZDATED", "ZZAFTER"]],
    ["as an old template without sections has them", [line("ZZOPEN of {{company.name}}."), sign, line("ZZAFTER")], ["ZZOPEN", "ZZWORDSa", "ZZWORDSb", "ZZAFTER"]],
  ])("stands above them before it is made and after, on the page, in the PDF and in Word: %s", async (name, content, words) => {
    const template = (await createTemplate(t.ctx, { name: "ZZ UX TEST Signs " + name, category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value;
    const page = makeSetupPage(t.ctx, t.company.id, template.id);
    await page.read();
    await page.add([own("here-a")], orderWithAdded(page.live, ["here-a"], liveSectionRows(page.live).length, true));
    const { documentId } = await page.generate();
    const { live: made, revision } = await getEditableDocument(t.ctx, { documentId });
    const live = made!;
    const signed = await pickLiveSections(t.ctx, { documentId, added: [own("here-b")] });
    const next = addLiveSections(live, JSON.parse(signed.json) as LiveDocument, orderWithAdded(live, ["here-b"], liveSectionRows(live).length, true));
    await saveLiveDocument(t.ctx, { documentId, revision, contentJson: next.doc, liveState: next.state, sections: [signed] });
    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    inOrder(stored.content, words);
    const pdf = await readPdfPages((await readGeneratedPdf(t.ctx, { documentId })).bytes);
    inOrder(JSON.stringify(pdf), [...words.filter((word) => word !== "ZZAFTER"), "Name", "ZZAFTER"]);
    const file = await JSZip.loadAsync(await renderDocumentDocx(t.ctx, stored));
    const xml = await file.file("word/document.xml")!.async("text");
    inOrder(xml, words);
    // The signature block itself, by its line for the name.
    expect(xml.indexOf("Name")).toBeGreaterThan(xml.lastIndexOf("ZZWORDSb"));
  }, 60_000);
});
