// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { setField } from "@/lib/live-doc/set-field";
import type { SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// People of a made document with live fields, through the server. Chrome is not under test here; each mark comes back with a place of its own.
vi.mock("@/lib/pdf/html-to-signable-pdf", async () => {
  const { linkSignMarks } = await import("@/lib/pdf/link-sign-marks");
  return {
    htmlToSignablePdf: async ({ html }: { html: string }) => ({
      bytes: new TextEncoder().encode("%PDF-1.4 ZZ UX TEST"),
      anchors: linkSignMarks(html).marks.map(({ mark }, index) => ({ ...mark, page: 1, x: 0.1, y: index / 100, width: 0.3, height: 0.05 })),
    }),
  };
});

const LIST = "repeat.directors";
const AGENTS = "repeat.contacts.zz_agents";
// Made-up numbers, not real people's.
const IDS = ["S1234567D", "S7654321Z", "T1112223A"];
const TYPED = "F9998887K";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const sign: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } };
const section = (id: string, repeat: SectionAttrs["repeat"], ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), repeat }, content });
const SIGN = section("sign", "directors", line("I, {{director.name}}, {{director.identificationNumber}}"), sign);
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, content: TiptapNode[] = [line("ZZ of {{company.name}}"), SIGN], names = ["ZZ Tan", "ZZ Lim"], picks?: (keys: string[]) => Record<string, string[]>) {
  const user = await makeVaultUser(label, GRANTS);
  const { workspaceId, company, ctx } = user;
  workspaces.push(workspaceId);
  const officer = (name: string, index: number) => db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name, idNumberEncrypted: encryptText(IDS[index]!), idNumberPrefix: IDS[index]![0]!, idNumberLast4: IDS[index]!.slice(-4), idNumberHash: "zz-" + IDS[index], identificationType: "NRIC" } });
  const officers: Awaited<ReturnType<typeof officer>>[] = [];
  for (const [index, name] of names.entries()) officers.push(await officer(name, index));
  const template = await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST People", content: "", createdById: user.userId, placeholders: [], contentJson: { type: "doc", content } as unknown as Prisma.InputJsonObject } });
  const keys = officers.map((one) => "officer:" + one.id);
  const started = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: {}, ...(picks ? { people: { [company.id]: picks(keys) } } : {}) });
  const { itemId, documentId } = started.items[0]!;
  expect(await generateBatchItem(ctx, { batchId: started.batchId, itemId })).toMatchObject({ status: "GENERATED" });
  const open = async () => {
    const { live, revision } = await getEditableDocument(ctx, { documentId });
    return { live: live!, revision };
  };
  const save = async (change: (live: LiveDocument) => LiveDocument) => {
    const { live, revision } = await open();
    const next = change(live);
    return saveLiveDocument(ctx, { documentId, revision, contentJson: next.doc, liveState: next.state });
  };
  const row = () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  const signers = async () => {
    const { signAnchors, pdfFileId } = await row();
    // A page without signature blocks has no places to keep.
    const stored = signAnchors as SignAnchors | null;
    if (stored) expect(stored.pdfFileId).toBe(pdfFileId);
    return (stored?.anchors ?? []).map((one) => one.person?.key);
  };
  const leave = (index: number) => db.companyOfficer.update({ where: { id: officers[index]!.id }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 86_400_000) } });
  return { ...user, officer, keys, documentId, open, save, row, signers, leave };
}
const add = (live: LiveDocument, list: string, people: LivePerson[]) => people.reduce((next, person) => addPerson(next, list, person), live);

describe("people of a live document (integration)", () => {
  it("each has a copy with a signature place of their own; one added in the editor gets theirs with the same save, one taken out loses it", async () => {
    const t = await setup("live-people", undefined, ["ZZ Lim", "ZZ Tan"]);
    expect(await t.signers()).toEqual(t.keys);
    const ong = await t.officer("ZZ Ong", 2);
    const key = "officer:" + ong.id;
    const { live } = await t.open();
    const beside = await loadLiveEditor(t.ctx, { documentId: t.documentId, companyId: t.company.id, live });
    expect(beside.lists[LIST]!.map((one) => one.key)).toEqual([t.keys[0], key, t.keys[1]]);
    const people = await pickLivePeople(t.ctx, { documentId: t.documentId, list: LIST, person: key });
    expect(JSON.stringify(people)).not.toContain(IDS[2]);
    await t.save((now) => removePerson(add(now, LIST, people), LIST, t.keys[0]!));
    expect(await t.signers()).toEqual([t.keys[1], key]);
    const { content, contentJson, liveState } = await t.row();
    expect(content).toContain("I, ZZ Ong, " + IDS[2]);
    expect(content).not.toContain("ZZ Lim");
    expect(JSON.stringify([contentJson, liveState])).not.toMatch(new RegExp(IDS.join("|")));
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, action: "DOCUMENT_CONTENT_EDITED" } });
    expect(audit.after).toMatchObject({ peopleAdded: 1, peopleTakenOut: 1 });
    // An older version comes back with the places it was printed with.
    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 1, seenVersion: 2 });
    expect(await t.signers()).toEqual(t.keys);
  });

  it("nothing the browser says about a person is taken, and one of another company is refused", async () => {
    const t = await setup("live-people-forged", undefined, ["ZZ Tan"]);
    const ong = await t.officer("ZZ Ong", 2);
    const [person] = await pickLivePeople(t.ctx, { documentId: t.documentId, list: LIST, person: "officer:" + ong.id });
    const forged = { ...person!, fields: { ...person!.fields, name: { value: "ZZ Forged", source: "company" as const } } };
    await expect(t.save((now) => add(now, LIST, [forged]))).rejects.toThrow("not possible here");
    await expect(t.save((now) => add(now, LIST, [{ ...person!, key: "officer:zz-nobody" }]))).rejects.toThrow("no longer available");
    const other = await setup("live-people-other");
    await expect(pickLivePeople(t.ctx, { documentId: t.documentId, list: LIST, person: other.keys[0] })).rejects.toThrow();
    await expect(pickLivePeople(t.ctx, { documentId: other.documentId, list: LIST, person: t.keys[0] })).rejects.toThrow();
    expect((await t.row()).revision).toBe(1);
  });

  it("somebody who has left cannot be added or brought back, by name; whoever is in the document can still be taken out", async () => {
    const t = await setup("live-people-left");
    await t.save((now) => removePerson(now, LIST, t.keys[1]!));
    await t.leave(1);
    await expect(t.save((now) => add(now, LIST, now.state.removedPeople[LIST]!))).rejects.toThrow("ZZ Lim is no longer one of the people");
    await expect(pickLivePeople(t.ctx, { documentId: t.documentId, list: LIST, person: t.keys[1] })).rejects.toThrow("ZZ Lim is no longer one of the people");
    const { live } = await t.open();
    expect((await loadLiveEditor(t.ctx, { documentId: t.documentId, companyId: t.company.id, live })).lists[LIST]!.map((one) => one.name)).toEqual(["ZZ Tan"]);
    await t.save((now) => removePerson(now, LIST, t.keys[0]!));
    expect(await t.signers()).toEqual([]);
  });

  it("an ID number typed for one person prints in full in their copy and is masked in all that is stored, also once they are out", async () => {
    const t = await setup("live-people-typed");
    const person = { list: LIST, key: t.keys[0]! };
    await t.save((now) => ({ ...now, state: setField(now.state, { key: "identificationNumber", person }, { value: TYPED, source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: null }) }));
    const masked = async () => {
      const [doc, versions, audit] = [await t.row(), await db.generatedDocumentVersion.findMany({ where: { documentId: t.documentId } }), await db.auditLog.findMany({ where: { workspaceId: t.workspaceId } })];
      expect(JSON.stringify([doc.contentJson, doc.liveState, doc.placeholderData, versions, audit])).not.toContain(TYPED);
    };
    expect((await t.row()).content).toContain("I, ZZ Tan, " + TYPED);
    await masked();
    await t.save((now) => removePerson(now, LIST, person.key));
    expect((await t.row()).content).not.toContain(TYPED);
    await masked();
    await t.save((now) => add(now, LIST, now.state.removedPeople[LIST]!));
    expect((await t.row()).content).toContain("I, ZZ Tan, " + TYPED);
  });
});

describe("a letter whose values are read again (integration)", () => {
  const each = [line("{{#each officers as officer}}"), line("Listed {{officer.name}}"), line("{{/each}}")];

  it("drops an officer who has left from every list, says so once, and keeps what was typed about the others", async () => {
    const t = await setup("live-letter-left", [line("ZZ of {{company.name}}"), ...each, SIGN]);
    const stays = { list: LIST, key: t.keys[1]! };
    await t.save((now) => ({ ...now, state: setField(now.state, { key: "name", person: stays }, { value: "ZZ Lim Ah Moi", source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: null }) }));
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "" });
    await t.leave(0);
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "ZZ Tan is no longer listed for this company, so they were taken out of this letter." });
    const { content } = await t.row();
    expect(content).not.toContain("ZZ Tan");
    expect(content).toContain("Listed ZZ Lim");
    expect(content).toContain("I, ZZ Lim Ah Moi, " + IDS[1]);
    expect(await t.signers()).toEqual([t.keys[1]]);
    const revision = (await t.row()).revision;
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "" });
    expect((await t.row()).revision).toBe(revision);
  });

  it("reads a changed name again, and refuses when nothing of the letter would be left", async () => {
    const t = await setup("live-letter-name", [SIGN], ["ZZ Tan"]);
    await db.companyOfficer.update({ where: { id: t.keys[0]!.slice(8) }, data: { name: "ZZ Tan Renamed" } });
    await refreshLetterValues(t.ctx, t.documentId);
    const { content, revision } = await t.row();
    expect(content).toContain("I, ZZ Tan Renamed, ");
    await t.leave(0);
    await expect(refreshLetterValues(t.ctx, t.documentId)).rejects.toThrow("Nothing of it is left");
    expect((await t.row()).revision).toBe(revision);
  });

  it("in a list of contacts, a director who left goes though they are still a contact; a contact picked as one stays", async () => {
    const ids: string[] = [];
    const t = await setup("live-letter-contacts", [line("ZZ"), section("Agents", "contacts", line("Agent {{contact.name}}"))], ["ZZ Tan"], (keys) => ({ "repeat.contacts.zz-agents": keys }));
    for (const fullName of ["ZZ Linked", "ZZ Only a contact"]) ids.push((await db.contact.create({ data: { workspaceId: t.workspaceId, contactType: "INDIVIDUAL", fullName } })).id);
    const linked = await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "SECRETARY", name: "ZZ Linked", contactId: ids[0] } });
    for (const id of ids) {
      const people = await pickLivePeople(t.ctx, { documentId: t.documentId, list: AGENTS, person: "contact:" + id });
      await t.save((now) => add(now, AGENTS, people));
    }
    expect((await t.row()).content.match(/Agent [\w ]+/g)).toEqual(["Agent ZZ Tan", "Agent ZZ Linked", "Agent ZZ Only a contact"]);
    await db.companyOfficer.update({ where: { id: linked.id }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 86_400_000) } });
    expect((await refreshLetterValues(t.ctx, t.documentId))!.people).toContain("ZZ Linked is no longer listed");
    expect((await t.row()).content.match(/Agent [\w ]+/g)).toEqual(["Agent ZZ Tan", "Agent ZZ Only a contact"]);
  });
});
