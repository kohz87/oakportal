// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { pickSetupAnswer } from "@/server/generation/setup/pick-setup-answer";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRecordFixture } from "./helpers/make-record-fixture";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// Made-up numbers, not real people's.
const TAN = "S1234567D";
const LIM = "T7654321Z";
const TYPED = "S7654321A";
const BASE: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["templates", "UPDATE"], ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...lines: string[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content: lines.map(line) });
const RESOLUTION: TiptapNode = {
  type: "doc",
  content: [
    section("open", { use: "required" }, "Of {{company.name}}, UEN {{company.uen}}, on {{meeting.date}}.", "Write to {{contact.email}}."),
    section("bank", { use: "off", rule: { field: "has_bank", op: "equals", value: "Yes" } }, "Bank {{bank.name}}."),
    section("mail", { use: "off", rule: { field: "contact.email", op: "truthy" } }, "By e-mail."),
    section("nominee", { use: "on" }, "Nominee {{nominee.name}}, ID {{nominee.idNumber}}, {{nominee.email}}."),
    section("people", { repeat: "directors" }, "Director {{director.name}}, {{director.identificationNumber}}"),
  ],
};
const CONSENT: TiptapNode = { type: "doc", content: [section("open", { use: "required" }, "Consent of {{nominee.name}} to {{company.name}} on {{meeting.date}}.")] };
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const user = await makeVaultUser(label, [...BASE, ["contacts", "READ"]]);
  workspaces.push(user.workspaceId);
  const plainUser = await makeUser({ name: "ZZ UX TEST Plain" });
  const role = await makeRole(user.workspaceId, BASE);
  await makeMembership(plainUser.id, user.workspaceId, role.id);
  const contact = async (fullName: string, email: string) => {
    const one = await db.contact.create({ data: { workspaceId: user.workspaceId, contactType: "INDIVIDUAL", fullName } });
    await db.contactDetail.create({ data: { workspaceId: user.workspaceId, contactId: one.id, detailType: "EMAIL", value: email } });
    return one;
  };
  const main = await contact("ZZ Main", "zz.main@example.test");
  await db.companyContact.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, contactId: main.id, relationship: "Primary", isPrimary: true } });
  const officer = async (name: string, id: string, contactId?: string) =>
    db.companyOfficer.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "DIRECTOR", name, contactId, idNumberEncrypted: encryptText(id), idNumberPrefix: id.slice(0, 1), idNumberLast4: id.slice(-4), idNumberHash: "zz-" + id + user.workspaceId, identificationType: "NRIC" } });
  const tan = await officer("ZZ Tan", TAN, (await contact("ZZ Tan", "zz.tan@example.test")).id);
  // A post linked to a contact goes by the contact's key.
  const tanKey = "contact:" + tan.contactId;
  const lim = await officer("ZZ Lim", LIM);
  const template = async (name: string, contentJson: TiptapNode) => {
    const { value } = await createTemplate(user.ctx, { name, category: "RESOLUTION", pageSize: "A4", contentJson });
    const fields = [{ type: "field", key: "nominee.name", valueType: "person", options: ["directors"] }, { type: "field", key: "meeting.date", valueType: "date", label: "Date of the meeting" }];
    const kept = (value.placeholders as { key: string }[]).filter(({ key }) => !fields.some((one) => one.key === key));
    return db.documentTemplate.update({ where: { id: value.id }, data: { placeholders: [...kept, ...fields] as Prisma.InputJsonArray } });
  };
  const [resolution, consent] = [await template("ZZ UX TEST Resolution", RESOLUTION), await template("ZZ UX TEST Consent", CONSENT)];
  const templateIds = [resolution.id, consent.id];
  const templateVersions = { [resolution.id]: resolution.version, [consent.id]: consent.version };
  return { ...user, plain: personCtx(plainUser.id, user.workspaceId, role.id), tan, tanKey, lim, resolution, consent, templateIds, templateVersions };
}
type Setup = Awaited<ReturnType<typeof setup>>;
const input = (t: Setup, more: Record<string, unknown> = {}) => ({ templateIds: t.templateIds, templateVersions: t.templateVersions, companyId: t.company.id, open: t.templateIds, ...more });
const open = (t: Setup, more: Record<string, unknown> = {}, ctx: Ctx = t.ctx) => openSetupDocuments(ctx, input(t, more));
const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
const say = (live: LiveDocument, text: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, line(text)] } : node)) } });
const page = (live: LiveDocument) => renderLiveHtml(live);
async function start(t: Setup, more: Record<string, unknown>, ctx: Ctx = t.ctx) {
  return startGenerationBatch(ctx, { templateIds: t.templateIds, templateVersions: t.templateVersions, companyIds: [t.company.id], fillDefaults: true, ...more });
}
const make = (ctx: Ctx, started: Awaited<ReturnType<typeof start>>, templateId: string, shown?: LiveDocument) => {
  const item = started.items.find((one) => one.templateId === templateId)!;
  return generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId, ...(shown ? { shown: JSON.stringify(shown) } : {}) }).then(async (result) => ({ result, stored: await row(item.documentId), itemId: item.itemId }));
};
const answersOf = (t: Setup) => ({ masterValues: { "meeting.date": "2026-12-01", has_bank: "Yes", "bank.name": "ZZ Bank" }, companyAnswers: { [t.company.id]: { "nominee.name": { person: "officer:" + t.lim.id, origin: "listed" } } } });

describe("documents before they are made (integration)", () => {
  it("are made nowhere, with record values, defaults and masked ID numbers, and are what the drafts then are", async () => {
    const t = await setup("setup-same");
    const opened = await open(t, answersOf(t));
    expect(await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
    const [first, second] = opened.documents;
    expect(page(first!.live)).toContain("Of Kopi Lane Holdings Pte. Ltd., UEN 201812345K, on 1 Dec 2026.");
    expect(JSON.stringify(opened)).not.toMatch(new RegExp(TAN + "|" + LIM));
    expect(first!.record).toMatchObject({ "company.name": "Kopi Lane Holdings Pte. Ltd.", "contact.email": "zz.main@example.test" });
    expect(Object.keys(opened.settled.people)).toEqual(["repeat.directors"]);
    expect(opened.problems).toEqual([]);

    // One was written in, the other never sent: both are what was on the page.
    const mine = say(first!.live, "My own words <i>");
    const started = await start(t, answersOf(t));
    const a = await make(t.ctx, started, t.resolution.id, mine);
    const b = await make(t.ctx, started, t.consent.id);
    expect([a.result.status, b.result.status]).toEqual(["GENERATED", "GENERATED"]);
    expect(renderLiveHtml({ doc: a.stored.contentJson, state: a.stored.liveState } as unknown as LiveDocument)).toBe(page(mine));
    expect(renderLiveHtml({ doc: b.stored.contentJson, state: b.stored.liveState } as unknown as LiveDocument)).toBe(page(second!.live));
    expect(a.stored.content).toContain("My own words &lt;i&gt;");
    // The full numbers are on the printed page only.
    expect(a.stored.content).toContain(LIM);
    expect(JSON.stringify([a.stored.liveState, a.stored.contentJson, a.stored.placeholderData])).not.toMatch(new RegExp(TAN + "|" + LIM));
  });

  it("a changed answer reaches every document that asks it and leaves the wording alone", async () => {
    const t = await setup("setup-spread");
    const before = await open(t, answersOf(t));
    const mine = say(before.documents[0]!.live, "My own words");
    const after = await open(t, { ...answersOf(t), masterValues: { "meeting.date": "2027-02-03", has_bank: "No" } });
    const laid = refillLive(after.documents[0]!.live, mine)!;
    expect(page(laid)).toContain("on 3 Feb 2027.");
    expect(page(laid)).toContain("My own words");
    expect(page(laid)).not.toContain("Bank ");
    expect(page(after.documents[1]!.live)).toContain("on 3 Feb 2027.");
    // Back again: the section returns as it was left.
    expect(page(refillLive((await open(t, answersOf(t))).documents[0]!.live, laid)!)).toBe(page(mine));
  });

  it("an answer for one document only stays in that document, and its draft is made with it", async () => {
    const t = await setup("setup-own");
    const own = { [t.company.id]: { [t.consent.id]: { masterValues: { "meeting.date": "2027-05-06" }, companyAnswers: { "nominee.name": { person: t.tanKey, origin: "listed" }, "company.name": { text: "ZZ Renamed" } } } } };
    const opened = await open(t, { ...answersOf(t), own });
    expect(page(opened.documents[0]!.live)).toContain("Kopi Lane Holdings Pte. Ltd., UEN 201812345K, on 1 Dec 2026.");
    expect(page(opened.documents[1]!.live)).toContain("Consent of ZZ Tan to ZZ Renamed on 6 May 2027.");
    const started = await start(t, { ...answersOf(t), own });
    expect((await make(t.ctx, started, t.consent.id)).stored.content).toContain("Consent of ZZ Tan to ZZ Renamed on 6 May 2027.");
    expect((await make(t.ctx, started, t.resolution.id)).stored.content).toContain("on 1 Dec 2026.");
    expect((await db.auditLog.findMany({ where: { workspaceId: t.workspaceId, action: "GENERATION_RECORD_CHANGED" } })).map((one) => one.summary)).toEqual([expect.stringContaining("Changed Company name of Kopi Lane Holdings Pte. Ltd.")]);
    await expect(start(t, { own: { [t.company.id]: { zz_other: {} } } })).rejects.toThrow("not in this batch");
  });

  it("a typed ID number is seen by who typed it, and stored nowhere but beside the document", async () => {
    const t = await setup("setup-typed");
    const more = { ...answersOf(t), companyAnswers: { [t.company.id]: { "nominee.name": { text: "ZZ Ong", details: { "nominee.idNumber": TYPED } } } } };
    const { documents } = await open(t, more);
    expect(page(documents[0]!.live)).toContain("Nominee ZZ Ong, ID " + TYPED);
    const { stored, result } = await make(t.ctx, await start(t, more), t.resolution.id, documents[0]!.live);
    expect(result.status).toBe("GENERATED");
    expect(stored.content).toContain("ID " + TYPED);
    expect(JSON.stringify([stored.liveState, stored.contentJson, stored.placeholderData])).not.toContain(TYPED);
    expect(JSON.stringify(await db.auditLog.findMany({ where: { workspaceId: t.workspaceId } }))).not.toContain(TYPED);
  });

  it("somebody who may not read contacts is shown none of their details, blank or not, and the draft has them", async () => {
    const t = await setup("setup-hidden");
    const opened = await open(t, answersOf(t), t.plain);
    expect(JSON.stringify(opened)).not.toContain("example.test");
    const { live, held, record } = opened.documents[0]!;
    // ZZ Lim has no e-mail and the company's contact has one: both read the same.
    expect([live.state.fields["contact.email"]!.value, live.state.fields["nominee.email"]!.value]).toEqual([HIDDEN_CONTACT_VALUE, HIDDEN_CONTACT_VALUE]);
    expect([held, live.state.sections.mail!.on, Object.hasOwn(record, "contact.email")]).toEqual([["mail"], true, false]);
    const { stored, result } = await make(t.plain, await start(t, answersOf(t), t.plain), t.resolution.id, live);
    expect(result).toMatchObject({ status: "GENERATED", missing: ["nominee.email"] });
    expect(stored.content).toContain("Write to zz.main@example.test.");
    const pick = await pickSetupAnswer(t.plain, { companyId: input(t).companyId, templateId: t.resolution.id, key: "nominee.name", answer: { person: "officer:" + t.lim.id, origin: "listed" } }).catch((err: Error) => err.message);
    expect(pick).toMatchObject({ "nominee.name": { value: "ZZ Lim" }, "nominee.email": { value: HIDDEN_CONTACT_VALUE } });
  });

  it("the server takes nothing from the page that nobody typed: a forged value, person, section or ID number makes no document", async () => {
    const t = await setup("setup-forged");
    const { live } = (await open(t, answersOf(t))).documents[0]!;
    const { fields, people, sections } = live.state;
    const state = (some: Partial<LiveDocument["state"]>): LiveDocument => ({ ...live, state: { ...live.state, ...some } });
    const list = "repeat.directors";
    const forged: [LiveDocument, RegExp][] = [
      [state({ fields: { ...fields, "company.uen": { ...fields["company.uen"]!, value: "ZZFORGED" } } }), /changed after this page was opened: .*UEN/i],
      [state({ people: { ...people, [list]: people[list]!.map((one) => ({ ...one, fields: { ...one.fields, name: { value: "ZZ Forged", source: "company" as const } } })) } }), /changed after this page was opened/],
      [state({ fields: { ...fields, "nominee.idNumber": { ...fields["nominee.idNumber"]!, value: "S••••999Z", source: "person", idKey: "officer:" + t.tan.id } } }), /ID number|no longer one of/],
      [state({ sections: { ...sections, bank: { on: false, by: "rule", parked: live.doc.content![1] as never, pattern: null } } }), /./],
      [{ ...live, doc: { ...live.doc, content: [...live.doc.content!, { type: "script" }] } }, /./],
    ];
    for (const [shown, problem] of forged) {
      const { result, stored } = await make(t.ctx, await start(t, answersOf(t)), t.resolution.id, shown);
      expect([result.status, stored.content]).toEqual(["FAILED", ""]);
      expect(result.message).toMatch(problem);
    }
    const markup = await make(t.ctx, await start(t, answersOf(t)), t.resolution.id, say(live, "<script>alert(1)</script>"));
    expect(markup.stored.content).not.toContain("<script");
  });

  it("a record changed after the page was read stops that document in words, and trying again with the page read again makes it", async () => {
    const t = await setup("setup-moved");
    const { live } = (await open(t, answersOf(t))).documents[0]!;
    const started = await start(t, answersOf(t));
    await db.company.update({ where: { id: t.company.id }, data: { name: "ZZ New Name" } });
    const mine = say(live, "My own words");
    const failed = await make(t.ctx, started, t.resolution.id, mine);
    expect(failed.result).toMatchObject({ status: "FAILED", message: expect.stringContaining("Read the document again") });
    const again = refillLive((await open(t, answersOf(t))).documents[0]!.live, mine)!;
    const { result, stored } = await make(t.ctx, started, t.resolution.id, again);
    expect(result.status).toBe("GENERATED");
    expect(stored.content).toMatch(/Of ZZ New Name.*My own words/s);
  });

  it("a template changed since says so, and the text the page showed is kept until it is read again", async () => {
    const t = await setup("setup-version");
    const { live } = (await open(t)).documents[0]!;
    const { value } = await updateTemplate(t.ctx, t.resolution.id, { name: "ZZ UX TEST Resolution", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [section("open", { use: "required" }, "Another text.")] } });
    const kept = await open(t);
    expect([kept.versions[t.resolution.id], page(kept.documents[0]!.live)]).toEqual([value.version, page(live)]);
    expect(value.version).toBeGreaterThan(t.resolution.version);
    const again = (await open(t, { templateVersions: kept.versions })).documents[0]!.live;
    expect(page(again)).toContain("Another text.");
    expect(refillLive(again, live)).toBeNull();
  });

  it("who left is told and taken out, an answer still being typed is shown, and Create refuses what the page told", async () => {
    const t = await setup("setup-gone");
    const people = { [t.company.id]: { "repeat.directors": ["officer:" + t.lim.id, t.tanKey] } };
    const first = await open(t, { ...answersOf(t), people });
    const keys = first.settled.people["repeat.directors"]!;
    await db.companyOfficer.update({ where: { id: t.lim.id }, data: { isCurrent: false } });
    const more = { ...answersOf(t), people: { [t.company.id]: { "repeat.directors": keys } }, masterValues: { "meeting.date": "2026-1" } };
    const opened = await open(t, more);
    expect(opened.problems.map(({ message }) => message).join(" ")).toContain("ZZ Lim");
    expect(opened.settled.people["repeat.directors"]).toHaveLength(1);
    expect(opened.settled.companyAnswers["nominee.name"]).toEqual({ none: true });
    expect(page(opened.documents[0]!.live)).toContain("on 2026-1.");
    await expect(start(t, more)).rejects.toThrow(/ZZ Lim|Date of the meeting/);
  });

  it("a person added on the page comes as the server lists them", async () => {
    const t = await setup("setup-add");
    const none = await open(t, { people: { [t.company.id]: { "repeat.directors": [] } } });
    expect(none.documents[0]!.live.state.people["repeat.directors"]).toEqual([]);
    const all = await open(t);
    const [tan] = all.documents[0]!.live.state.people["repeat.directors"]!.filter((one) => one.fields.name!.value === "ZZ Tan");
    const ref = { templateIds: t.templateIds, templateVersions: t.templateVersions, companyId: t.company.id };
    expect((await pickSetupPeople(t.ctx, { ...ref, templateId: t.resolution.id, list: "repeat.directors", person: tan!.key }))[0]!.fields).toMatchObject({ name: { value: "ZZ Tan" }, identificationNumber: { value: expect.stringContaining("•") } });
    await expect(pickSetupPeople(t.ctx, { ...ref, templateId: t.consent.id, list: "repeat.directors", person: tan!.key })).rejects.toThrow("no such list");
  });

  it("a Word template gives its questions alone, with the company's values as it prints them", async () => {
    const t = await makeRecordFixture("setup-word");
    workspaces.push(t.ws.id);
    const word = await t.word(["company.name", "custom.zz_reason"]);
    const company = await t.company("ZZ Kopi");
    const { documents } = await openSetupDocuments(t.plain, { templateIds: [word.id], companyId: company.id, open: [word.id], masterValues: { "custom.zz_reason": "ZZ because" } });
    expect(documents).toMatchObject([{ word: true, live: { state: { fieldOrder: ["custom.zz_reason", "company.name"], fields: { "custom.zz_reason": { value: "ZZ because" }, "company.name": { value: "ZZ Kopi" } } } } }]);
  });
});
