// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { addLiveSections } from "@/lib/live-doc/sections/add-live-sections";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { moveLiveSection } from "@/lib/live-doc/sections/move-live-section";
import { orderWithAdded } from "@/lib/live-doc/sections/order-with-added";
import { removeLiveSections } from "@/lib/live-doc/sections/remove-live-sections";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { pickLiveSections } from "@/server/generation/live/sections/pick-live-sections";
import type { SignedSection } from "@/server/generation/live/sections/signed-section";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId: string;
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("draft-sections");
  await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name: "ZZ UX TEST Director" } });
  const contentJson = { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("one", { numbered: true }, line("RESOLVED one.")), section("two", { numbered: true, use: "off" }, line("RESOLVED two."))] };
  templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Minutes", category: "OTHER", pageSize: "A4", contentJson })).value.id;
  await db.templatePartial.create({ data: { workspaceId: t.workspaceId, name: "zz-each", displayName: "ZZ Each", category: "OTHER", content: "", placeholders: [], createdById: t.userId, settings: { repeat: "directors" }, contentJson: { type: "doc", content: [line("I, {{director.name}}, agree.")] } as unknown as Prisma.InputJsonObject } });
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
const text = (html: string) => html.replace(/^[\s\S]*<body[^>]*>/, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u2060/g, " ").replace(/\s+/g, " ").trim();
async function draft() {
  const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [templateId], companyIds: [t.company.id], fillDefaults: true });
  await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
  return items[0]!.documentId;
}
const open = async (documentId: string) => {
  const { live, revision, companyId } = await getEditableDocument(t.ctx, { documentId });
  return { live: live!, revision, added: (await loadLiveEditor(t.ctx, { documentId, companyId, live: live! })).added };
};
const save = (documentId: string, revision: number, live: LiveDocument, sections: readonly SignedSection[] = []) => saveLiveDocument(t.ctx, { documentId, revision, contentJson: live.doc, liveState: live.state, sections });
const pick = (documentId: string, ...added: AddedSection[]) => pickLiveSections(t.ctx, { documentId, added });
const join = (live: LiveDocument, piece: SignedSection, id: string, index: number) => addLiveSections(live, JSON.parse(piece.json) as LiveDocument, orderWithAdded(live, [id], index, false));
const LIBRARY = ["zz-bank", "zz-office", "zz-each"];
const written = (id: string): AddedSection => ({ id, own: { name: "ZZ Own", category: "OTHER", wording: "ZZ my own words.", use: "on" } });

type Step = { what: "library" | "own" | "move" | "switch" | "write" | "remove" | "person" | "save"; a: number; b: number };
const steps = fc.array(fc.record({ what: fc.constantFrom<Step["what"]>("library", "own", "move", "move", "switch", "write", "remove", "person", "save"), a: fc.nat(20), b: fc.nat(20) }), { minLength: 1, maxLength: 7 });
// A person's steps in the editor of a draft, saved when they save and at the end.
async function play(documentId: string, all: readonly Step[]) {
  let { live, revision, added: signed } = await open(documentId);
  const words = new Map<string, string>();
  for (const [at, { what, a, b }] of [...all, { what: "save" as const, a: 0, b: 0 }].entries()) {
    const rows = liveSectionRows(live);
    const one = rows[a % rows.length]!;
    const id = "here-" + at;
    if (what === "library" || what === "own") {
      const piece = await pick(documentId, what === "own" ? written(id) : { id, library: LIBRARY[a % LIBRARY.length]!, ...(b % 2 ? { once: true as const } : {}) });
      signed = [...signed, piece];
      live = join(live, piece, id, b % (rows.length + 1));
    } else if (what === "move") live = moveLiveSection(live, one.id, b % rows.length);
    else if (what === "switch") live = switchLiveSection(live, one.id, !one.on);
    else if (what === "remove" && one.added) {
      live = removeLiveSections(live, [one.id]);
      words.delete(one.id);
    } else if (what === "write") {
      const node = live.doc.content!.find((part) => part.attrs!.id === one.id);
      if (!node) continue;
      words.set(one.id, "own" + at);
      live = { ...live, doc: { ...live.doc, content: live.doc.content!.map((part) => (part === node ? { ...part, content: [...part.content!.filter((block) => !/^own\d+$/.test(block.content?.[0]?.text ?? "")), line("own" + at)] } : part)) } };
    } else if (what === "person") {
      const [person] = live.state.people["repeat.directors"] ?? [];
      const [away] = live.state.removedPeople["repeat.directors"] ?? [];
      live = person ? removePerson(live, "repeat.directors", person.key) : away ? addPerson(live, "repeat.directors", away) : live;
    } else if (what === "save") {
      ({ revision } = await save(documentId, revision, live, signed));
    }
  }
  return { live, words };
}

describe("the sections of a draft that was made (integration)", () => {
  it("can be added, moved, switched, written in and taken out, and the stored page is what was on the screen", async () => {
    await fc.assert(
      fc.asyncProperty(steps, async (all) => {
        const documentId = await draft();
        const { live, words } = await play(documentId, all);
        const stored = await row(documentId);
        const again = (await open(documentId)).live;
        expect(liveSectionRows(again)).toEqual(liveSectionRows(live));
        expect(renderLiveHtml(again)).toBe(renderLiveHtml(live));
        expect(text(stored.content)).toBe(text(renderLiveHtml(live)));
        const numbers = liveSectionRows(again).flatMap(({ number }) => number ?? []);
        expect(numbers).toEqual(numbers.map((_, i) => i + 1 + "."));
        expect(text(stored.content)).toContain("Of Kopi Lane Holdings Pte. Ltd.");
        for (const [id, said] of words) expect(JSON.stringify(again.doc.content!.find((node) => node.attrs!.id === id) ?? again.state.sections[id]!.parked)).toContain(said);
      }),
      // Found by the tests: a section for each director was added, the director taken out, and then the section. The draft could not be saved any more.
      { numRuns: 30, examples: [[[{ what: "library", a: 2, b: 0 }, { what: "save", a: 0, b: 0 }, { what: "person", a: 0, b: 0 }, { what: "remove", a: 0, b: 0 }]]] },
    );
  }, 240_000);

  it("takes no wording for a new section from the browser: only what this server made, for this document", async () => {
    const [mine, other] = [await draft(), await draft()];
    const { live, revision } = await open(mine);
    const piece = await pick(mine, { id: "here-1", library: "zz-bank" });
    const joined = join(live, piece, "here-1", 1);
    const before = await row(mine);
    const lie = piece.json.replace("RESOLVED that", "ZZ FORGED that");
    expect(lie).not.toBe(piece.json);
    const refused: [LiveDocument, SignedSection[]][] = [
      [joined, []],
      [join(live, { ...piece, json: lie }, "here-1", 1), [{ json: lie, mac: piece.mac }]],
      [joined, [{ ...piece, mac: "x" }]],
      [joined, [await pick(other, { id: "here-1", library: "zz-bank" })]],
    ];
    for (const [now, sections] of refused) await expect(save(mine, revision, now, sections)).rejects.toThrow();
    expect(await row(mine)).toEqual(before);
    await save(mine, revision, joined, [piece]);
    expect((await row(mine)).content).toContain("RESOLVED that");
  });

  it("that were added, saved, taken out and saved again can come back with Undo", async () => {
    const documentId = await draft();
    const start = await open(documentId);
    const piece = await pick(documentId, { id: "here-1", library: "zz-each" });
    const joined = join(start.live, piece, "here-1", 0);
    await save(documentId, start.revision, joined, [piece]);
    // Another day: the page has only what it was opened with.
    const opened = await open(documentId);
    const { revision } = await save(documentId, opened.revision, removeLiveSections(opened.live, ["here-1"]), opened.added);
    await save(documentId, revision, opened.live, opened.added);
    expect(text((await row(documentId)).content)).toContain("I, ZZ UX TEST Director, agree.");
  });

  it("refuses one that is empty, in the recycle bin or not there, by name", async () => {
    const documentId = await draft();
    await db.templatePartial.create({ data: { workspaceId: t.workspaceId, name: "zz-empty", displayName: "ZZ Empty", category: "OTHER", content: "", placeholders: [], createdById: t.userId, contentJson: { type: "doc", content: [{ type: "paragraph" }] } } });
    await expect(pick(documentId, { id: "here-1", library: "zz-empty" })).rejects.toThrow("“ZZ Empty”");
    await expect(pick(documentId, { id: "here-1", library: "zz-nowhere" })).rejects.toThrow("“zz-nowhere” is not in the library any more");
  });
});

describe("a paper that is final (integration)", () => {
  it("never changes, whatever is sent to it: any order, switch, added section or words, with what the server signed before", async () => {
    await fc.assert(
      fc.asyncProperty(steps, fc.constantFrom("FINALIZED" as const, "ARCHIVED" as const), async (all, status) => {
        const documentId = await draft();
        const start = await open(documentId);
        const piece = await pick(documentId, { id: "here-late", library: "zz-bank" });
        const twin = await draft();
        const { live } = await play(twin, all);
        await finaliseGeneratedDocument(t.ctx, { documentId });
        if (status === "ARCHIVED") await db.generatedDocument.update({ where: { id: documentId }, data: { status } });
        const locked = await row(documentId);
        for (const [now, signed] of [[live, []], [start.live, []], [join(start.live, piece, "here-late", 0), [piece]]] as [LiveDocument, SignedSection[]][]) {
          for (const revision of [start.revision, locked.revision]) await expect(save(documentId, revision, now, signed)).rejects.toThrow("finalised");
        }
        await expect(pick(documentId, written("here-2"))).rejects.toThrow("finalised");
        expect(await row(documentId)).toEqual(locked);
      }),
      { numRuns: 10 },
    );
  }, 240_000);
});
