// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { librarySectionNode } from "@/lib/templates/library/library-section-node";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { createTemplate } from "@/server/templates/create-template";
import { getTemplate } from "@/server/templates/get-template";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { loadSectionWordings } from "@/server/templates/library/load-section-wordings";
import { saveSectionToLibrary } from "@/server/templates/library/save-section-to-library";
import { templateAsSections } from "@/server/templates/template-as-sections";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { asOldConversion } from "../helpers/as-old-conversion";
import { convertSample } from "../helpers/convert-sample";
import { resolutionWordFile } from "../helpers/resolution-word-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeRole } from "./helpers/make-role";
import { markOldConversion } from "./helpers/mark-old-conversion";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const DATED = "Dated this 23 day of December, 2026";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const json = (value: unknown) => value as Prisma.InputJsonObject;
const words = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,.])/g, "$1");
const VALUES = { "resolution.date": "2026-12-23", "custom.bankName": "ZZ Bank", "custom.newOffice": "1 ZZ Road" };

const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
async function fixture(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const row = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
  const publish = async (id: string, contentJson: TiptapNode) => updateTemplate(t.ctx, id, { name: "ZZ UX TEST Sections", category: "RESOLUTION", pageSize: "A4", contentJson }, (await row(id)).version, { allSections: true });
  const start = (templateId: string, more: object = {}) => startGenerationBatch(t.ctx, { templateIds: [templateId], companyIds: [t.company.id], fillDefaults: true, masterValues: VALUES, ...more });
  const make = async (templateId: string, more: object = {}) => {
    const { batchId, items } = await start(templateId, more);
    expect(await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
    return db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } });
  };
  return { ...t, row, publish, start, make };
}

describe("Add section and what the library holds (integration)", () => {
  it("leaves out Word files, text from before the editor, scopes with a signature block and what is in the recycle bin, and the server refuses each by name", async () => {
    const t = await fixture("tsj-add");
    const signature: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["name"] } };
    const add = (name: string, more: object) => db.templatePartial.create({ data: { workspaceId: t.workspaceId, name, displayName: "ZZ UX TEST " + name, category: "OTHER", content: "", placeholders: [], createdById: t.userId, ...more } });
    await add("zz-word", { contentJson: { oakDoc: { fileName: "zz.docx" } } });
    const old = await add("zz-old", { content: "<p>ZZ imported words</p>", contentJson: Prisma.DbNull });
    await add("zz-scope", { category: "AGREEMENT", contentJson: json(doc(line("ZZ scope"), signature)) });
    await add("zz-plain-scope", { category: "AGREEMENT", contentJson: json(doc(line("ZZ scope"))) });
    await add("zz-signed", { contentJson: json(doc(line("ZZ signed"), signature)) });
    const used = await add("zz-used", { contentJson: json(doc(line("ZZ used"), signature)) });
    const family = await db.serviceFamily.create({ data: { workspaceId: t.workspaceId, code: "zz", name: "ZZ family" } });
    await db.serviceVariant.create({ data: { workspaceId: t.workspaceId, familyId: family.id, code: "zz", name: "ZZ Accounting", serviceCadence: "ONE_TIME", sowPartialId: used.id } });
    await add("zz-binned", { contentJson: json(doc(line("ZZ binned"))), deletedAt: new Date() });
    const stops = Object.fromEntries((await listLibrarySections(t.ctx)).map(({ name, stop }) => [name, stop ?? null]));
    expect(stops).toEqual({ "zz-bank": null, "zz-office": null, "zz-plain-scope": null, "zz-signed": null, "zz-word": "word", "zz-old": "older", "zz-scope": "signed", "zz-used": "signed" });
    const refused: [string, string][] = [["zz-word", "is still a Word file. Convert it"], ["zz-old", "holds only text from before the editor. Open it"], ["zz-scope", "signature block"], ["zz-used", "signature block"], ["zz-binned", "not in the library any more"]];
    for (const [name, why] of refused) await expect(loadSectionWordings(t.ctx, ["zz-bank", name])).rejects.toThrow(why);
    expect(Object.keys(await loadSectionWordings(t.ctx, ["zz-signed", "zz-plain-scope"])).sort()).toEqual(["zz-plain-scope", "zz-signed"]);

    // A template that follows a Word file already is told so at Publish, not that nothing is written there.
    const linked = doc({ type: "oakSection", attrs: newSectionAttrs("w", "ZZ Word", "on"), content: [line("{{> zz-word}}")] });
    await expect(t.publish(t.template.id, linked)).rejects.toThrow("“ZZ UX TEST zz-word” is still a Word file. Convert it");
    // Published on its own page, the older one can be added, and prints.
    await updatePartial(t.ctx, old.id, { name: "zz-old", displayName: "ZZ UX TEST zz-old", category: "OTHER", contentJson: doc(line("ZZ imported words")) });
    const entry = (await listLibrarySections(t.ctx)).find((one) => one.name === "zz-old")!;
    expect(entry.stop).toBeUndefined();
    await t.publish(t.template.id, doc(librarySectionNode(entry, "s1")));
    expect(words((await t.make(t.template.id)).content)).toContain("ZZ imported words");
  }, 60_000);

  it("saving a section keeps its heading once: over the link here, beside the wording there", async () => {
    const t = await fixture("tsj-share");
    const section = { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Seal", "on"), numbered: true, numberStop: true }, content: [line("ZZ SEAL"), line("that a seal be used.")] };
    const saved = await saveSectionToLibrary(t.ctx, { templateId: t.template.id, section });
    // What the paper is told the library has is what it has, so nothing is drawn twice or asked about at Publish.
    expect(saved.wording).toEqual((await loadSectionWordings(t.ctx, [saved.name]))[saved.name]);
    expect(JSON.stringify(saved.wording)).not.toContain("ZZ SEAL");
    await t.publish(t.template.id, doc({ ...section, content: saved.content }));
    expect((await t.make(t.template.id)).content.match(/ZZ SEAL/g)).toHaveLength(1);
  }, 60_000);
});

describe("an old conversion from Word and a list of sections (integration)", () => {
  it("prints the same whichever comes first, the repair of its dates and letters or its publish as sections", async () => {
    const t = await fixture("tsj-dates");
    await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name: "ZZ UX TEST Director" } });
    const word = stampLetter((await convertSample(await resolutionWordFile())).doc, "now");
    const old = async () => {
      const { value } = await createTemplate(t.ctx, { name: "ZZ UX TEST Old", category: "RESOLUTION", pageSize: "A4", contentJson: word });
      await markOldConversion(value.id);
      return db.documentTemplate.update({ where: { id: value.id }, data: { contentJson: json(asOldConversion(word)), resolutionPreset: json(t.preset) } });
    };
    const before = await old();
    const wanted = (await t.make(before.id)).content;
    expect(words(wanted)).toContain(DATED);
    expect(wanted).not.toMatch(/georgia/i);

    // Its page: repaired as it is read, then turned.
    await t.publish(before.id, (await templateAsSections(t.ctx, await getTemplate(t.ctx, before.id))).doc);
    // The stored text turned as it is.
    const raw = await old();
    await t.publish(raw.id, (await templateAsSections(t.ctx, raw)).doc);
    for (const { id } of [before, raw]) {
      expect((await t.row(id)).resolutionPreset).toBeNull();
      expect(words((await t.make(id)).content)).toBe(words(wanted));
      expect((await t.make(id)).content).not.toMatch(/georgia/i);
    }

    // Sections with the mistake that were stored before anything repaired them are repaired when they are read.
    const { doc: made } = await templateAsSections(t.ctx, await t.row(before.id));
    const late = await t.row(before.id);
    await db.documentTemplate.update({ where: { id: late.id }, data: { contentJson: json({ ...made, content: made.content!.map((node) => (JSON.stringify(node).includes("Dated") ? asOldConversion(node) : node)) }) } });
    const document = await t.make(late.id);
    expect(words(document.content)).toBe(words(wanted));
    expect((await getEditableDocument(t.ctx, { documentId: document.id })).repaired).toBe(false);
    await finaliseGeneratedDocument(t.ctx, { documentId: document.id });
  }, 120_000);
});

describe("drafts from before their template was published as sections (integration)", () => {
  it("one that is made opens, saves and is finalised as it was; one that is not made yet goes on with the text it was started with, or names what the new one can't take", async () => {
    const t = await fixture("tsj-drafts");
    const own = { own: { [t.company.id]: { [t.template.id]: { resolutions: { subject: "ZZ Own subject", items: [{ id: "mine", kind: "CUSTOM", heading: "ZZ OWN", body: "RESOLVED as we wrote." }, ...t.preset.sections] } } } } };
    const made = await t.make(t.template.id, own);
    const { version } = t.template;
    await t.publish(t.template.id, (await templateAsSections(t.ctx, await t.row(t.template.id))).doc);

    const opened = await getEditableDocument(t.ctx, { documentId: made.id });
    expect([opened.stops, opened.repaired]).toEqual([[], false]);
    await saveLiveDocument(t.ctx, { documentId: made.id, revision: opened.revision, contentJson: opened.live!.doc, liveState: opened.live!.state });
    await finaliseGeneratedDocument(t.ctx, { documentId: made.id });
    const locked = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.id } });
    expect([locked.status, words(locked.content)]).toEqual(["FINALIZED", words(made.content)]);
    expect(words(locked.content)).toContain("ZZ OWN");

    // The draft keeps the version its page showed, and with it the place for its own resolutions.
    expect(words((await t.make(t.template.id, { ...own, templateVersions: { [t.template.id]: version } })).content)).toBe(words(made.content));
    // Read again it has none: nothing is made and nothing is left out in silence.
    const count = () => db.generatedDocument.count({ where: { workspaceId: t.workspaceId } });
    const had = await count();
    await expect(t.start(t.template.id, own)).rejects.toThrow("has no place for the resolutions given, so nothing was made");
    expect(await count()).toBe(had);
  }, 60_000);
});

describe("a template of sections and the recycle bin (integration)", () => {
  it("comes back with the sections it follows, and prints as before", async () => {
    const t = await fixture("tsj-bin");
    const owner = { ...t.ctx, roleId: (await makeRole(t.workspaceId, ["templates", "partials", "bin", "generation", "companies", "contacts", "vault", "billing", "automations"].flatMap((one) => (["READ", "CREATE", "UPDATE", "DELETE"] as const).map((action): [string, typeof action] => [one, action])))).id };
    const { doc: made } = await templateAsSections(t.ctx, await t.row(t.template.id));
    await t.publish(t.template.id, made);
    const before = words((await t.make(t.template.id)).content);
    await moveToBin(owner, { templateIds: [t.template.id], sectionIds: [t.bank.id, t.office.id] });
    await restoreTemplate(owner, { id: t.template.id });
    const back = await templateAsSections(t.ctx, await getTemplate(t.ctx, t.template.id));
    expect([back.notes, listSections(back.doc).map(({ attrs }) => attrs.title)]).toEqual([[], listSections(made).map(({ attrs }) => attrs.title)]);
    expect(words((await t.make(t.template.id)).content)).toBe(before);
  }, 60_000);
});
