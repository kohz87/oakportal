// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { addedPick } from "@/lib/templates/party/added-pick";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import { setLiveValues } from "@/app/(staff)/documents/_live/_lib/set-live-values";
import { typedValue } from "@/app/(staff)/documents/_live/_lib/typed-value";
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

const line = (words: string) => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const LIST = "repeat.officers.secretary";

// A company whose secretary is its nominee director too, and a resolution whose standard clause names the secretary: the list stands in the clause, not in the template.
async function setup(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const secretary = { type: "oakSection", attrs: { ...newSectionAttrs("who", "ZZ Secretary", "required"), repeat: "officers", posts: ["secretary"] }, content: [line("{{officer.name}}, {{officer.role}}, is appointed.")] };
  await db.templatePartial.update({ where: { id: t.office.id }, data: { contentJson: { type: "doc", content: [line("RESOLVED that:"), secretary] } } });
  const contact = (fullName: string) => db.contact.create({ data: { workspaceId: t.workspaceId, fullName, contactType: "INDIVIDUAL" } });
  const officer = (name: string, role: "NOMINEE_DIRECTOR" | "SECRETARY" | "DIRECTOR", contactId?: string) => db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, name, role, contactId } });
  const both = await contact("ZZ Both Posts");
  await officer("ZZ Both Posts", "NOMINEE_DIRECTOR", both.id);
  await officer("ZZ Both Posts", "SECRETARY", both.id);
  const director = await officer("ZZ Only Director", "DIRECTOR");
  const outside = await contact("ZZ From Contacts");
  const base = { templateIds: [t.template.id], companyId: t.company.id };
  const open = (more: object = {}) => openSetupDocuments(t.ctx, { ...base, masterValues: { "resolution.date": "2026-12-25" }, open: base.templateIds, ...more });
  const own = (people: Record<string, string[]>) => ({ own: { [t.company.id]: { [t.template.id]: { people } } } });
  // All that is kept about these people.
  const records = async () => [await db.companyOfficer.findMany({ where: { companyId: t.company.id }, orderBy: { id: "asc" } }), await db.contact.findMany({ where: { workspaceId: t.workspaceId }, orderBy: { id: "asc" } }), await db.companyContact.findMany({ where: { companyId: t.company.id } })];
  const pick = (person: string) => pickSetupPeople(t.ctx, { ...base, templateId: t.template.id, list: LIST, person });
  return { ...t, both: "contact:" + both.id, director: "officer:" + director.id, outside: "contact:" + outside.id, open, own, pick, records };
}

describe("the people of a document before it is made (integration)", () => {
  it("can be chosen for a list that stands in a standard clause of its resolutions: a nominee director who is the secretary too", async () => {
    const t = await setup("ppl-clause");
    const { documents, problems } = await t.open();
    expect(Object.keys(documents[0]!.live.state.people)).toContain(LIST);
    expect(problems.map(({ message }) => message)).toEqual(["Choose who to list under Secretary for Kopi Lane Holdings Pte. Ltd."]);
    const [picked] = await t.pick(t.both);
    expect(picked).toMatchObject({ key: t.both, fields: { name: { value: "ZZ Both Posts" }, role: { value: "Secretary" } } });
  });

  it("are missing no more once they are chosen for that document alone", async () => {
    const t = await setup("ppl-own");
    expect((await t.open(t.own({ [LIST]: [t.both] }))).problems).toEqual([]);
  });

  it("may be anybody of the company, whatever the list is for, and anybody in the contacts, with a role typed for this document; the drafts keep them and reading the records again does too", async () => {
    const t = await setup("ppl-anybody");
    const director = (await t.pick(t.director))[0]!;
    const outside = (await t.pick(t.outside))[0]!;
    expect(director.fields).toMatchObject({ name: { value: "ZZ Only Director" }, role: { value: "Director", source: "company" } });
    expect(outside.fields).toMatchObject({ name: { value: "ZZ From Contacts" }, role: { value: "", source: "contact" } });
    // As an ordinary pick they are refused as before: only somebody's own hand puts them there.
    expect((await t.open(t.own({ [LIST]: [t.director] }))).problems[0]!.message).toContain("no longer one of the people this company lists here");

    const { people } = t.own({ [LIST]: [addedPick(t.director), addedPick(t.outside)] }).own[t.company.id]![t.template.id]!;
    const answers = { own: { [t.company.id]: { [t.template.id]: { people, masterValues: { "resolution.date": "2026-12-25" } } } } };
    const { documents, problems } = await t.open({ ...answers, masterValues: {} });
    expect(problems).toEqual([]);
    const live = documents[0]!.live;
    expect(live.state.people[LIST]!.map(({ key, fields }) => [key, fields.name!.value])).toEqual([[t.director, "ZZ Only Director"], [t.outside, "ZZ From Contacts"]]);
    const typed = { doc: live.doc, state: setLiveValues(live.state, { role: typedValue("ZZ Named secretary") }, { list: LIST, key: t.outside }, t.userId) };
    const before = await t.records();
    const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: {}, fillDefaults: true, ...answers });
    await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(typed) });
    const { documentId } = items[0]!;
    const text = async () => (await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(await text()).toContain("ZZ Only Director, Director, is appointed. ZZ From Contacts, ZZ Named secretary, is appointed.");
    expect(await t.records()).toEqual(before);

    // In the made draft: the records are read again, and one more is added.
    await refreshLetterValues(t.ctx, documentId);
    expect(await text()).toContain("ZZ From Contacts, ZZ Named secretary, is appointed.");
    // What was answered for this document alone is still its answer.
    expect(await text()).toContain("Dated 25 Dec 2026");
    expect((await pickLivePeople(t.ctx, { documentId, list: LIST, person: t.both }))[0]!.fields.role!.value).toBe("Secretary");
  });

  it("stand in the order they were picked in: on the page before it is made, in the made document, after its records are read again, and among the signers", async () => {
    const t = await setup("ppl-order");
    for (const keys of [[t.outside, t.both, t.director], [t.director, t.outside, t.both]]) {
      const answers = { own: { [t.company.id]: { [t.template.id]: { people: { [LIST]: keys.map((key) => (key === t.both ? key : addedPick(key))) }, masterValues: { "resolution.date": "2026-12-25" } } } } };
      const [opened] = (await t.open({ ...answers, masterValues: {} })).documents;
      expect(opened!.live.state.people[LIST]!.map((one) => one.key)).toEqual(keys);
      const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: {}, fillDefaults: true, ...answers });
      await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(opened!.live) });
      const { documentId } = items[0]!;
      const stored = async () => checkLiveJson(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }));
      const made = await stored();
      expect(made.state.people[LIST]!.map((one) => one.key)).toEqual(keys);
      // Moved in the made draft, saved, and read again.
      const other = [keys[2]!, keys[0]!, keys[1]!];
      const moved = arrangePeople(made, LIST, other);
      const { revision } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      await saveLiveDocument(t.ctx, { documentId, revision, contentJson: moved.doc, liveState: moved.state });
      await refreshLetterValues(t.ctx, documentId);
      expect((await stored()).state.people[LIST]!.map((one) => one.key)).toEqual(other);
      const names = Object.fromEntries(made.state.people[LIST]!.map((one) => [one.key, one.fields.name!.value]));
      const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      const at = other.map((key) => content.indexOf(names[key]!));
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it("who lose the post they were listed for are taken out of a draft, though the company still knows them", async () => {
    const t = await setup("ppl-left");
    const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: { "resolution.date": "2026-12-25" }, fillDefaults: true, ...t.own({ [LIST]: [t.both] }) });
    await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
    await db.companyOfficer.updateMany({ where: { companyId: t.company.id, role: "SECRETARY" }, data: { isCurrent: false, cessationDate: new Date("2026-01-01") } });
    const { documentId } = items[0]!;
    await refreshLetterValues(t.ctx, documentId);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content).not.toContain("ZZ Both Posts");
  });
});
