// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import type { AddedSection, DocumentSections } from "@/lib/templates/sections/document-sections-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId: string;
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const CONTENT = [section("open", { use: "required" }, line("Of {{company.name}}.")), section("one", { numbered: true, numberStop: true }, line("RESOLVED one.")), section("two", { numbered: true, numberStop: true, use: "off" }, line("RESOLVED two.")), section("last", { use: "required" }, line("Dated {{resolution.date}}."))];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("document-sections");
  templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Minutes", category: "OTHER", pageSize: "A4", contentJson: { type: "doc", content: CONTENT } })).value.id;
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const VALUES = { "resolution.date": "2026-12-25", "custom.bankName": "ZZ Bank" };
const text = (html: string) => html.replace(/^[\s\S]*<body[^>]*>/, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u2060/g, " ").replace(/\s+/g, " ").trim();
const page = (live: LiveDocument) => text(renderLiveHtml(live));
const own = (sections: DocumentSections) => ({ own: { [t.company.id]: { [templateId]: { sections } } } });
const ticks = (given: Record<string, boolean>) => ({ sections: { batch: {}, companies: { [t.company.id]: { [templateId]: given } } } });
const open = (more: object = {}) => openSetupDocuments(t.ctx, { templateIds: [templateId], masterValues: VALUES, companyId: t.company.id, open: [templateId], ...more });
const start = (more: object = {}) => startGenerationBatch(t.ctx, { templateIds: [templateId], masterValues: VALUES, companyIds: [t.company.id], fillDefaults: true, ...more });
const make = async (more: object, shown?: LiveDocument) => {
  const { batchId, items } = await start(more);
  const ref = { batchId, itemId: items[0]!.itemId };
  expect(await generateBatchItem(t.ctx, { ...ref, ...(shown ? { shown: JSON.stringify(shown) } : {}) })).toMatchObject({ status: "GENERATED" });
  return { ref, row: await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } }) };
};
const BANK: AddedSection = { id: "here-bank", library: "zz-bank" };
const THANKS: AddedSection = { id: "here-thanks", own: { name: "ZZ Thanks", category: "RESOLUTION", wording: "RESOLVED to thank {{custom.chair}}.", use: "on" } };

describe("the sections of one document before it is made (integration)", () => {
  it("in any order, switched and added to, are what the draft prints, numbered from 1 over what is on, with what always prints", async () => {
    const orders = fc.shuffledSubarray(["open", "one", "two", "last", BANK.id, THANKS.id], { minLength: 1 });
    await fc.assert(
      fc.asyncProperty(orders, fc.boolean(), fc.boolean(), async (order, one, two) => {
        const more = { ...own({ order, added: [BANK, THANKS] }), ...ticks({ one, two }) };
        const { documents, problems } = await open(more);
        expect(problems).toEqual([]);
        const { live } = documents[0]!;
        const rows = liveSectionRows(live);
        const added = [BANK.id, THANKS.id].filter((id) => order.includes(id));
        expect(rows.map(({ id }) => id).sort()).toEqual(["last", "one", "open", "two", ...added].sort());
        expect(rows.map(({ id }) => id).filter((id) => order.includes(id))).toEqual(order);
        const numbers = rows.flatMap(({ number }) => number ?? []);
        expect(numbers).toEqual(numbers.map((_, i) => i + 1 + "."));
        const shown = page(live);
        for (const words of ["Of Kopi Lane", "Dated 25 Dec 2026."]) expect(shown).toContain(words);
        expect([shown.includes("RESOLVED one."), shown.includes("RESOLVED two."), shown.includes("opened with ZZ Bank"), shown.includes("RESOLVED to thank")]).toEqual([one, two, added.includes(BANK.id), added.includes(THANKS.id)]);
        const { row } = await make(more, live);
        expect(text(row.content)).toBe(shown);
      }),
      { numRuns: 15 },
    );
  }, 180_000);

  it("ask only what those that are in it need, and the questions of one that was added", async () => {
    const asked = async (order: string[]) => (await open(own({ order, added: [BANK, THANKS] }))).documents[0]!.live.state.fieldOrder.filter((key) => key.startsWith("custom."));
    expect(await asked(["open", "one", "two", "last"])).toEqual([]);
    expect((await asked(["open", "one", "two", THANKS.id, "last", BANK.id])).sort()).toEqual(["custom.bankName", "custom.chair"]);
  });

  it("have the library's words as the server reads them, and one that cannot be used stops the document by name", async () => {
    const add = (name: string, more: object) => db.templatePartial.create({ data: { workspaceId: t.workspaceId, name, displayName: "ZZ UX TEST " + name, category: "OTHER", content: "", placeholders: [], createdById: t.userId, ...more } });
    await add("zz-empty", { contentJson: { type: "doc", content: [{ type: "paragraph" }] } });
    await add("zz-binned", { contentJson: { type: "doc", content: [line("ZZ binned")] }, deletedAt: new Date() });
    for (const [library, why] of [["zz-empty", "“ZZ UX TEST zz-empty”"], ["zz-binned", "“ZZ UX TEST zz-binned” is in the recycle bin"], ["zz-nowhere", "“zz-nowhere” is not in the library any more"]] as const) {
      const more = own({ order: ["open", "here-x", "one", "two", "last"], added: [{ id: "here-x", library }] });
      const { problems, documents } = await open(more);
      expect(problems).toEqual([{ templateId, sectionId: "here-x", message: expect.stringContaining(why) as string }]);
      expect(documents[0]!.live.state.sectionOrder).toEqual(["open", "one", "two", "last"]);
      await expect(start(more)).rejects.toThrow(why);
    }
    const forged = { id: "here-x", library: "zz-bank", words: "ZZ forged" } as unknown as AddedSection;
    await expect(open(own({ order: ["here-x"], added: [forged] }))).rejects.toThrow();
    await expect(open(own({ order: ["one"], added: [{ ...BANK, id: "one" }] }))).rejects.toThrow();
  });

  it("belong to that document alone, and a draft that was made is made again the same after a crash", async () => {
    const more = { ...own({ order: ["last", BANK.id, "one", "open", "two"], added: [BANK] }) };
    const { row } = await make(more);
    expect(text(row.content)).toMatch(/^Dated 25 Dec 2026\. 1\. .*opened with ZZ Bank on 25 Dec 2026\. 2\. RESOLVED one\. Of Kopi Lane/);
    expect(text((await make({})).row.content)).toMatch(/^Of Kopi Lane Holdings Pte\. Ltd\. 1\. RESOLVED one\. Dated 25 Dec 2026\.$/);
    // Read while somebody puts the section in the recycle bin: a batch that was started has its words.
    const { batchId, items } = await start(more);
    await db.templatePartial.update({ where: { id: t.bank.id }, data: { deletedAt: new Date() } });
    try {
      expect(await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
    } finally {
      await db.templatePartial.update({ where: { id: t.bank.id }, data: { deletedAt: null } });
    }
  });
});

describe("an older draft whose template has changed since (integration)", () => {
  it("opens when a section that was switched off is gone, tells it once and drops the switch", async () => {
    const { documents, problems } = await open(ticks({ "gone-one": false, "gone-two": false, one: false }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ templateId, gone: true, dropped: ["gone-one", "gone-two"] });
    expect(problems[0]!.message).toContain("not in ZZ UX TEST Minutes any more");
    expect(page(documents[0]!.live)).not.toContain("RESOLVED one");
    // A batch made from it is not stopped by a switch that changes nothing.
    expect(text((await make(ticks({ "gone-one": false }))).row.content)).toContain("RESOLVED one.");
  });

  it("stops by name when a section that was switched on is gone, and the rest is shown meanwhile", async () => {
    const row = await db.documentTemplate.findUniqueOrThrow({ where: { id: templateId } });
    // The version it was in names it.
    await db.documentTemplateVersion.updateMany({ where: { templateId, version: row.version }, data: { contentJson: { type: "doc", content: [...CONTENT, section("gone-on", {}, line("ZZ"))] } as unknown as Prisma.InputJsonObject } });
    const { problems, documents } = await open(ticks({ "gone-on": true }));
    expect(problems).toEqual([{ templateId, sectionId: "gone-on", message: "“ZZ gone-on” was switched on here, but ZZ UX TEST Minutes does not have it any more. Leave it out, or add a section with its words." }]);
    expect(page(documents[0]!.live)).toContain("RESOLVED one.");
    await expect(start(ticks({ "gone-on": true }))).rejects.toThrow("“ZZ gone-on” was switched on here");
  });
});

describe("resolutions given as text for a template without a place for them (integration)", () => {
  const given = { masterValues: { ...VALUES, "resolution.items": "## ZZ GIVEN\nRESOLVED as given." } };

  it("stop the document until they are in its list, and are never left out in silence", async () => {
    const { problems } = await open(given);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ templateId, given: "resolutions" });
    expect(problems[0]!.message).not.toMatch(/nothing was made/i);
    await expect(start(given)).rejects.toThrow("has no place for the resolutions given");
    // As the page puts them in: out of the answers, and into the list.
    const list = { masterValues: { "resolution.items": "" }, sections: { order: ["open", "one", "two", THANKS.id, "last"], added: [{ ...THANKS, own: { ...("own" in THANKS ? THANKS.own : {}), name: "ZZ GIVEN", wording: "RESOLVED as given." } }] as AddedSection[] } };
    const put = { ...given, own: { [t.company.id]: { [templateId]: list } } };
    expect((await open(put)).problems).toEqual([]);
    expect(text((await make(put)).row.content)).toContain("RESOLVED as given.");
  });
});
