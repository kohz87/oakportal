// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { addLiveSections } from "@/lib/live-doc/sections/add-live-sections";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { pickLiveSections } from "@/server/generation/live/sections/pick-live-sections";
import type { SignedSection } from "@/server/generation/live/sections/signed-section";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

type Fixture = Awaited<ReturnType<typeof makeResolutionFixture>> & { templateId: string };
let mine: Fixture;
let theirs: Fixture;
const LIST = "repeat.directors";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const make = async (label: string): Promise<Fixture> => {
    const t = await makeResolutionFixture(label);
    for (const name of ["ZZ Tan", "ZZ Lim"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
    const contentJson = { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("each", { repeat: "directors" }, line("I, {{director.name}}, agree."))] };
    return { ...t, templateId: (await createTemplate(t.ctx, { name: "ZZ UX TEST Forged", category: "OTHER", pageSize: "A4", contentJson })).value.id };
  };
  [mine, theirs] = [await make("forged-mine"), await make("forged-theirs")];
}, 60_000);
afterAll(async () => {
  for (const { workspaceId } of [mine, theirs]) await deleteTestWorkspace(db, workspaceId);
});

const page = async (t: Fixture) => {
  const made = makeSetupPage(t.ctx, t.company.id, t.templateId, { masterValues: { "custom.bankName": "ZZ Bank", "resolution.date": "2026-12-25" } });
  await made.read();
  return made;
};
const draft = async (t: Fixture) => (await (await page(t)).generate()).documentId;
const join = (live: LiveDocument, { json }: SignedSection) => {
  const piece = JSON.parse(json) as LiveDocument;
  return addLiveSections(live, piece, [...baseSectionIds(live.state), ...baseSectionIds(piece.state)]);
};
const open = async (documentId: string) => {
  const { live, revision, companyId } = await getEditableDocument(mine.ctx, { documentId });
  return { live: live!, revision, added: (await loadLiveEditor(mine.ctx, { documentId, companyId, live: live! })).added };
};
const save = (documentId: string, revision: number, live: LiveDocument, sections: readonly SignedSection[]) => saveLiveDocument(mine.ctx, { documentId, revision, contentJson: live.doc, liveState: live.state, sections });

describe("sections somebody forged, or took from another document (integration)", () => {
  it("never get into a made draft: a seal is good for its own text, in its own document of its own workspace", async () => {
    const [here, other, away] = [await draft(mine), await draft(mine), await draft(theirs)];
    const one = await pickLiveSections(mine.ctx, { documentId: here, added: [{ id: "here-1", library: "zz-bank" }] });
    const two = await pickLiveSections(mine.ctx, { documentId: here, added: [{ id: "here-2", library: "zz-office" }] });
    // A section that was saved in another draft, with the seal its own editor got for it.
    const elsewhere = await open(other);
    const there = await pickLiveSections(mine.ctx, { documentId: other, added: [{ id: "here-1", own: { name: "ZZ Own", category: "OTHER", wording: "ZZ elsewhere.", use: "on" } }] });
    await save(other, elsewhere.revision, join(elsewhere.live, there), [there]);
    const [stored] = (await open(other)).added;
    const foreign = await pickLiveSections(theirs.ctx, { documentId: away, added: [{ id: "here-1", library: "zz-bank" }] });
    const { live, revision } = await open(here);
    const before = await db.generatedDocument.findUniqueOrThrow({ where: { id: here } });
    const forged: SignedSection[] = [
      { json: one.json, mac: two.mac },
      { json: one.json.replace("RESOLVED", "ZZ FORGED"), mac: one.mac },
      { json: " " + one.json, mac: one.mac },
      { json: one.json, mac: "" },
      { json: one.json, mac: one.mac.toLowerCase() },
      stored!,
      foreign,
    ];
    for (const piece of forged) await expect(save(here, revision, join(live, piece), [piece])).rejects.toThrow();
    expect(await db.generatedDocument.findUniqueOrThrow({ where: { id: here } })).toEqual(before);
    await save(here, revision, join(live, one), [one]);
  }, 60_000);

  it("never get into a document that is being made, and neither does a person's detail nobody typed", async () => {
    const one = await page(mine);
    const { live } = one;
    const attrs = (change: object): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node, at) => (at === 0 ? { ...node, attrs: { ...node.attrs, ...change } } : node)) } });
    const extra = section("here-9", {}, line("ZZ FORGED"));
    const refused: LiveDocument[] = [
      attrs({ title: "ZZ FORGED" }),
      attrs({ numbered: true }),
      { doc: { ...live.doc, content: [...live.doc.content!, extra] }, state: { ...live.state, sectionOrder: [...live.state.sectionOrder, "here-9"], sections: { ...live.state.sections, "here-9": { on: true, by: "default", parked: null, pattern: null } } } },
    ];
    // As the server takes it from a browser: past the page's own steps, which would put it right.
    const make = async (shown: LiveDocument) => {
      const { batchId, items } = await startGenerationBatch(mine.ctx, { templateIds: [mine.templateId], companyIds: [mine.company.id], masterValues: one.state.masterValues, own: one.state.own, fillDefaults: true });
      return { result: await generateBatchItem(mine.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(shown) }), documentId: items[0]!.documentId };
    };
    for (const shown of refused) expect((await make(shown)).result).toMatchObject({ status: "FAILED" });
    // Somebody taken out goes along with the words about them; what the browser says of them otherwise is not taken.
    const [gone] = live.state.people[LIST]!;
    const without = removePerson(live, LIST, gone!.key);
    one.edit(without);
    const [away] = without.state.removedPeople[LIST]!;
    const parked = Object.fromEntries(Object.entries(away!.parked).map(([id, copy]) => [id, { ...copy, attrs: { ...copy.attrs, title: "ZZ FORGED" }, content: [...copy.content!, line("ZZ my words.")] }]));
    const lied = { ...away!, idKey: "officer:zz", fields: { ...away!.fields, name: { ...away!.fields.name!, value: "ZZ FORGED" } }, parked };
    const { result, documentId } = await make({ ...without, state: { ...without.state, removedPeople: { [LIST]: [lied] } } });
    expect(result).toMatchObject({ status: "GENERATED" });
    const { state } = readStoredLive(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }))!;
    expect(JSON.stringify(state)).not.toContain("FORGED");
    expect(JSON.stringify(state.removedPeople)).toContain("ZZ my words.");
    expect(state.removedPeople[LIST]![0]).toMatchObject({ key: gone!.key, idKey: gone!.idKey });
  }, 60_000);
});
