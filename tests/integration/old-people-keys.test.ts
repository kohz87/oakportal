// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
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

  it("a draft envelope from before keeps its boxes, and is sent only once it is known who signs for the shares", async () => {
    const { made, id } = await madeBefore("zz-old-key-3");
    const first = await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies));
    if (first.status === "changed") await makeBatchEnvelope(t.sender, driver.input(made, 0, t.companies, { seal: first.seal }));
    const mine = async () => (await driver.envelopes()).find(({ documents }) => documents.some(({ generatedDocumentId }) => generatedDocumentId === id))!;
    const { id: envelopeId, recipients, fieldDefinitions, metadata } = await mine();
    expect(metadata).toMatchObject({ peopleBy: "record" });
    // As it was made then: the director of that name, with their email.
    const contactId = director.slice("contact:".length);
    const signer = recipients.find(({ type }) => type === "SIGNER")!;
    await db.esigningEnvelopeRecipient.update({ where: { id: signer.id }, data: { contactId, email: "zz.tan.siti@example.com" } });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: { madeByBatch: true } } });
    const asked = async () => (await validateEnvelopeForSend(t.sender, { envelopeId })).problems.filter(({ code }) => code === "SIGNER_UNSURE").map(({ recipientId }) => recipientId);
    expect(await asked()).toEqual([signer.id]);
    expect((await mine()).fieldDefinitions).toEqual(fieldDefinitions);
    await expect(sendEnvelope(t.sender, { envelopeId })).rejects.toThrow("only the name is the same");
    expect((await mine()).status).toBe("DRAFT");
    // Both are linked to one contact, so the key means one person: nothing is asked.
    const holding = shares.slice("shareholder:".length);
    await db.companyShareholder.update({ where: { id: holding }, data: { contactId } });
    expect(await asked()).toEqual([]);
    await db.companyShareholder.update({ where: { id: holding }, data: { contactId: null } });
    // Somebody without a contact signs there.
    await db.esigningEnvelopeRecipient.update({ where: { id: signer.id }, data: { contactId: null } });
    expect(await asked()).toEqual([]);
  }, 120_000);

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
