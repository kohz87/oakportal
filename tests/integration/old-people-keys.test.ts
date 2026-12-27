// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadSignatureBlocks } from "@/app/(staff)/documents/esigning/new/_data/load-signature-blocks";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { loadItemPicks } from "@/server/generation/people/load-item-picks";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { liveStateSchema } from "@/lib/live-doc/live-state-schema";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

const NAME = "ZZ Tan Siti";

// What was kept while shares typed by name were the director's of that name: one key, for two entries that are two people now.
describe.skipIf(!existsSync(chromePath()))("drafts and documents from before that hold a joined key", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let companyId = "";
  let director = "";
  let shares = "";
  let form = { id: "" };
  const driver = signingBatchDriver(() => t.sender, () => t.ws.id);

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    t = await makeSigningBatchFixture("old-keys");
    companyId = t.companies[0]!.id;
    director = "contact:" + (await db.companyOfficer.findFirstOrThrow({ where: { companyId, name: NAME } })).contactId;
    shares = "shareholder:" + (await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: NAME, shareholderType: "INDIVIDUAL", numberOfShares: 10, address: "1 ZZ Road" } })).id;
    const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
    form = (await createTemplate(t.maker, { name: "ZZ UX TEST Holders sign", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [line("{{company.name}}"), { type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "shareholders" }, content: [line("{{shareholder.name}} of {{shareholder.address}}"), { type: "oakSignature", attrs: { role: "Shareholder", fields: ["signature", "name"] } }] }] } })).value;
  }, 60_000);
  afterAll(() => deleteTestWorkspace(db, t.ws.id));

  // The document as it was kept before: the holder's lines under the director's key.
  async function madeBefore(sendKey: string) {
    const made = await driver.make([form], [t.companies[0]!], sendKey);
    const id = made.drafts[0]!.id;
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    const older = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(shares, director).replaceAll('"idKey":"' + director, '"idKey":"' + shares)) as Prisma.InputJsonObject;
    await db.generatedDocument.update({ where: { id }, data: { liveState: older(doc.liveState), contentJson: older(doc.contentJson), signAnchors: older(doc.signAnchors) } });
    return { made, id };
  }
  const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
  const peopleOf = async (id: string) => Object.values(liveStateSchema.parse((await row(id)).liveState).people).flat().filter(({ key }) => key.includes(":")).map(({ key, idKey }) => [key, idKey]);

  it("a made document keeps its people and its text: nobody left and nobody joined", async () => {
    const { id } = await madeBefore("zz-old-key-1");
    expect(await peopleOf(id)).toEqual([[director, shares]]);
    const text = (await row(id)).content;
    expect(text).toContain("1 ZZ Road");
    expect(await refreshLetterValues(t.sender, id)).toMatchObject({ people: "", left: [], joined: [] });
    expect(await peopleOf(id)).toEqual([[director, shares]]);
    expect((await row(id)).content).toBe(text);
  }, 120_000);

  it("sending asks again who signs for a key that means two people now, and never fills in the other one's email", async () => {
    const { made, id } = await madeBefore("zz-old-key-2");
    const first = await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies));
    const done = first.status === "changed" ? await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies, { seal: first.seal })) : first;
    expect(done.status).toBe("ready");
    const envelope = (await driver.envelopes()).find(({ documents }) => documents.some(({ generatedDocumentId }) => generatedDocumentId === id))!;
    expect(envelope.recipients.filter(({ type }) => type === "SIGNER").map(({ name, email, contactId }) => [name, email ?? "", contactId])).toEqual([[NAME, "", null]]);
  }, 120_000);

  // An envelope of a document from before, as it was made then: one signer for the block, and nothing noted about how people were told apart.
  async function draftBefore(sendKey: string, signer: { contactId?: string | null; officerId?: string | null }, blockKey = director) {
    const { made, id } = await madeBefore(sendKey);
    if (blockKey !== director) {
      const doc = await row(id);
      const older = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(director, blockKey).replaceAll(shares, blockKey)) as Prisma.InputJsonObject;
      await db.generatedDocument.update({ where: { id }, data: { liveState: older(doc.liveState), contentJson: older(doc.contentJson), signAnchors: older(doc.signAnchors) } });
    }
    const first = await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies));
    if (first.status === "changed") await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies, { seal: first.seal }));
    const mine = async () => (await driver.envelopes()).find(({ documents }) => documents.some(({ generatedDocumentId }) => generatedDocumentId === id))!;
    const { id: envelopeId, recipients, metadata } = await mine();
    expect(metadata).toMatchObject({ peopleBy: "record" });
    const recipientId = recipients.find(({ type }) => type === "SIGNER")!.id;
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: { contactId: null, officerId: null, email: "zz.tan.siti@example.com", ...signer } });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: { madeByBatch: true } } });
    const problems = async () => (await validateEnvelopeForSend(t.sender, { envelopeId })).problems.map((one) => [one.code, one.recipientId]);
    return { envelopeId, recipientId, mine, problems };
  }
  const post = async (role: "DIRECTOR" | "SECRETARY") => (await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId, name: NAME, role } })).id;

  // Counterexamples found (review): these three were refused, though the records say nothing against the signer, and no page could clear it.
  it("a draft from before whose signer only has the name in common is sent: a director's shares, a signer from the contacts, another post", async () => {
    const contactId = director.slice("contact:".length);
    const [one, two] = [await post("DIRECTOR"), await post("SECRETARY")];
    const drafts = [
      await draftBefore("zz-old-key-4", { contactId }),
      await draftBefore("zz-old-key-5", { contactId }, "officer:" + one),
      await draftBefore("zz-old-key-6", { officerId: two }, "officer:" + one),
    ];
    for (const { envelopeId, problems, mine } of drafts) {
      expect(await problems()).toEqual([]);
      await sendEnvelope(t.sender, { envelopeId });
      expect((await mine()).status).not.toBe("DRAFT");
    }
    await db.companyOfficer.updateMany({ where: { id: { in: [one, two] } }, data: { isCurrent: false, cessationDate: new Date("2020-01-01") } });
  }, 180_000);

  it("one whose signer is another person by the records keeps its boxes, and is sent once somebody chose the signer for the block", async () => {
    const { envelopeId, recipientId, mine, problems } = await draftBefore("zz-old-key-7", { contactId: director.slice("contact:".length) });
    const holding = shares.slice("shareholder:".length);
    const { fieldDefinitions } = await mine();
    await db.companyShareholder.update({ where: { id: holding }, data: idNumberFields("T7654321Z") });
    expect(await problems()).toEqual([["SIGNER_UNSURE", recipientId]]);
    expect((await mine()).fieldDefinitions).toEqual(fieldDefinitions);
    await expect(sendEnvelope(t.sender, { envelopeId })).rejects.toThrow("the company’s record has two people");
    // The page asks for that block, and saving its boxes as they were answers nothing.
    const [block] = await loadSignatureBlocks(t.sender, envelopeId);
    expect(block).toMatchObject({ who: NAME + ", Shareholder", again: true });
    const save = (chosen?: true) => setEnvelopeFields(t.sender, { envelopeId, fields: block!.lines.map(({ kind, label, page, rect }) => ({ envelopeDocumentId: block!.documentId, recipientId, page, ...rect, type: kind, label, required: true, chosen })) });
    await save();
    expect(await problems()).toEqual([["SIGNER_UNSURE", recipientId]]);
    await save(true);
    expect([await problems(), await loadSignatureBlocks(t.sender, envelopeId)]).toEqual([[], []]);
    await save();
    expect(await problems()).toEqual([]);
    await sendEnvelope(t.sender, { envelopeId });
    await db.companyShareholder.update({ where: { id: holding }, data: idNumberFields(null) });
  }, 180_000);

  it("a wizard draft and a batch from before open with the shares the list printed, and those of today are left as they are", async () => {
    const people = { "repeat.shareholders": [director], "repeat.contacts": [director] };
    const parted = { "repeat.shareholders": [director], "repeat.contacts": [director] };
    const byName = "officer:" + (await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId, name: NAME + " Two", role: "DIRECTOR" } })).id;
    const held = "shareholder:" + (await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: NAME + " Two", shareholderType: "INDIVIDUAL", numberOfShares: 5 } })).id;
    const old = { ...people, "repeat.shareholders": [byName], "repeat.directors": [byName] };
    const now = { ...parted, "repeat.shareholders": [held], "repeat.directors": [byName] };
    expect((await loadItemPicks(t.sender, companyId, { people: old })).people).toEqual(now);
    expect((await loadItemPicks(t.sender, companyId, { people: old, peopleBy: "record" })).people).toEqual(old);

    const state = { step: 3, steps: 3, templateIds: [form.id], companyIds: [companyId], category: "All", query: "", masterValues: {}, people: { [companyId]: old }, own: { [companyId]: { [form.id]: { people: old, peopleOrder: old } } } };
    const { id } = await saveWizardDraft(t.sender, { state });
    const opened = (await getWizardDraft(t.sender, id)).state;
    expect([opened.peopleBy, opened.people[companyId], opened.own[companyId]![form.id]!.people, opened.own[companyId]![form.id]!.peopleOrder]).toEqual(["record", now, now, now]);
    const saved = await saveWizardDraft(t.sender, { state: { ...state, peopleBy: "record" } });
    expect((await getWizardDraft(t.sender, saved.id)).state.people[companyId]).toEqual(old);
  });
});
