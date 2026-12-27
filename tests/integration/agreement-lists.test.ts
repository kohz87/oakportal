// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import { peopleOrder } from "@/lib/live-doc/people/people-order";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { chromePath } from "@/lib/pdf/chrome-path";
import { addedPick } from "@/lib/templates/party/added-pick";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { setLiveValues } from "@/app/(staff)/documents/_live/_lib/set-live-values";
import { typedValue } from "@/app/(staff)/documents/_live/_lib/typed-value";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSetupPage } from "./helpers/make-setup-page";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS = [
  "billing:CREATE", "billing:READ", "billing:UPDATE", "services:READ", "catalog:READ", "companies:READ", "contacts:READ", "templates:READ", "automations:READ", "generation:CREATE", "generation:READ", "generation:UPDATE",
  "vault:CREATE", "vault:READ", "esigning:CREATE", "esigning:READ", "esigning:UPDATE",
].map((one) => one.split(":") as [string, PermissionAction]);
const SIGNERS = "repeat.signers";
const REPS = "repeat.authorisedRepresentatives";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "required"), ...attrs }, content });
const LETTER: TiptapNode = {
  type: "doc",
  content: [
    section("open", {}, line("Letter to {{company.name}}.")),
    section("accept", { repeat: "signers" }, line("Signed by {{signer.name}}, {{signer.role}}."), { type: "oakSignature", attrs: { role: "{{signer.role}}", fields: ["signature", "name"] } }),
    section("reps", { repeat: "authorisedRepresentatives" }, line("Represented by {{authorisedRepresentative.name}}, {{authorisedRepresentative.role}}, {{authorisedRepresentative.email}}{{authorisedRepresentative.phoneAfterEmail}}.")),
  ],
};

describe.skipIf(!existsSync(chromePath()))("who signs a service agreement, and its representatives (integration)", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let templateId = "";
  let variantId = "";
  let outside = "";
  const officers: { id: string; name: string; contactId: string | null }[] = [];
  const officer = (at: number) => "officer:" + officers[at]!.id;
  const contactOf = (at: number) => "contact:" + officers[at]!.contactId!;

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("agr-lists", GRANTS);
    const { workspaceId } = staff;
    const contact = async (fullName: string, email: string | null) => {
      const { id } = await db.contact.create({ data: { workspaceId, contactType: "INDIVIDUAL", fullName } });
      if (email) await db.contactDetail.create({ data: { workspaceId, contactId: id, detailType: "EMAIL", value: email } });
      return id;
    };
    for (const name of ["ZZ Ang", "ZZ Bala", "ZZ Chew"]) officers.push(await db.companyOfficer.create({ data: { workspaceId, companyId: staff.company.id, role: "DIRECTOR", name, contactId: await contact(name, name.toLowerCase().replace(" ", ".") + "@example.com"), isCurrent: true } }));
    outside = "contact:" + (await contact("ZZ Outside", null));
    variantId = (await makeServiceCatalog(workspaceId)).variant.id;
    const partial = await db.templatePartial.create({ data: { workspaceId, name: "ZZ_SOW", content: "<p>ZZ Scope.</p>", placeholders: [], category: "AGREEMENT", createdById: staff.userId } });
    await db.serviceVariant.update({ where: { id: variantId }, data: { sowPartialId: partial.id } });
    await db.serviceVariantFeeTemplate.create({ data: { workspaceId, variantId, description: "ZZ Yearly fee", defaultAmountCents: BigInt(1000), billingFrequency: "ANNUALLY" } });
    templateId = (await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Letter", category: "CONTRACT", compositionType: "SERVICE_AGREEMENT", content: "<p>ZZ</p>", contentJson: LETTER as unknown as Prisma.InputJsonObject, placeholders: [], createdById: staff.userId } })).id;
  }, 60_000);
  afterAll(async () => {
    if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  });

  const body = (more: object = {}) => ({
    primaryCompanyId: staff.company.id, relatedCompanyIds: [], templateId, agreementDate: "2026-11-25", effectiveDate: "2026-12-01", termMonths: 12,
    representativeOfficerIds: [officers[1]!.id], signerOfficerIds: [officers[0]!.id, officers[1]!.id],
    items: [{ serviceVariantId: variantId, entityCompanyIds: [staff.company.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }], ...more,
  });
  const letter = async (more: object = {}) => {
    const draft = await createAgreementDraft(staff.ctx, body(more));
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    const documentId = draft.generatedDocumentId;
    const stored = async () => {
      const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      return { ...checkLiveJson(doc), revision: doc.revision, text: doc.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
    };
    const save = async (change: (live: LiveDocument) => LiveDocument | Promise<LiveDocument>) => {
      const { revision, text: _text, ...live } = await stored();
      void _text;
      const next = await change(live);
      await saveLiveDocument(staff.ctx, { documentId, revision, contentJson: next.doc, liveState: next.state });
    };
    const pick = async (list: string, person: string) => (await pickLivePeople(staff.ctx, { documentId, list, person }))[0]!;
    return { ...draft, documentId, stored, save, pick };
  };
  const keys = (live: LiveDocument, list: string) => live.state.people[list]!.map((one) => one.key);
  const type = (live: LiveDocument, list: string, key: string, values: Record<string, string>): LiveDocument => ({ doc: live.doc, state: setLiveValues(live.state, Object.fromEntries(Object.entries(values).map(([name, value]) => [name, typedValue(value)])), { list, key }, staff.userId) });
  const NEW = "new:zz1";
  // Whom an envelope asks to sign, as it lists them.
  const asked = async (envelopeId: string) => (await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] })).map(({ name, email }) => [name, email]);

  it("are two lists: one is changed, moved and added to without the other, and both stay when the agreement is read again", async () => {
    const one = await letter();
    expect([keys(await one.stored(), SIGNERS), keys(await one.stored(), REPS)]).toEqual([[officer(0), officer(1)], [officer(1)]]);
    const added = await Promise.all([contactOf(2), outside, NEW].map((person) => one.pick(REPS, person)));
    await one.save((live) => {
      const more = added.reduce((next, person) => addPerson(next, REPS, person), live);
      const named = type(type(more, REPS, NEW, { name: "ZZ Newcomer", role: "Clerk", phone: "+65 6000 0001" }), REPS, outside, { role: "Adviser" });
      return arrangePeople(named, REPS, [NEW, officer(1), contactOf(2), outside]);
    });
    const after = await one.stored();
    expect([keys(after, SIGNERS), keys(after, REPS)]).toEqual([[officer(0), officer(1)], [NEW, officer(1), contactOf(2), outside]]);
    expect(after.text).toContain("Represented by ZZ Newcomer, Clerk, +65 6000 0001. Represented by ZZ Bala, Director, zz.bala@example.com. Represented by ZZ Chew, Director, zz.chew@example.com.");
    // Somebody without an email or a phone number holds nothing up.
    expect(blankKeys(after)).toEqual([]);
    // The agreement now names others: the signers follow it, the representatives are the letter's own.
    await updateAgreementDraft(staff.ctx, { ...body({ representativeOfficerIds: [officers[0]!.id], signerOfficerIds: [officers[1]!.id] }), agreementId: one.agreementId });
    const again = await generateEngagementLetter(staff.ctx, { agreementId: one.agreementId });
    expect(again).toMatchObject({ people: "", missing: [] });
    const read = await one.stored();
    expect([keys(read, SIGNERS), keys(read, REPS)]).toEqual([[officer(1)], [NEW, officer(1), contactOf(2), outside]]);
    expect(read.text).toContain("Represented by ZZ Newcomer, Clerk, +65 6000 0001.");
  }, 60_000);

  it("gives e-signing exactly who signs in the letter, in its order, whoever its representatives are", async () => {
    const one = await letter();
    const added = await Promise.all([contactOf(2), NEW].map((person) => one.pick(SIGNERS, person)));
    await one.save((live) => {
      const more = type(added.reduce((next, person) => addPerson(next, SIGNERS, person), live), SIGNERS, NEW, { name: "ZZ Newcomer", role: "Clerk" });
      return arrangePeople(removePerson(more, SIGNERS, officer(0)), SIGNERS, [contactOf(2), officer(0), NEW, officer(1)]);
    });
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId: one.agreementId });
    expect(await asked(envelopeId)).toEqual([["ZZ Chew", "zz.chew@example.com"], ["ZZ Newcomer", null], ["ZZ Bala", "zz.bala@example.com"]]);
    expect(keys(await one.stored(), REPS)).toEqual([officer(1)]);
  }, 60_000);

  it("can be chosen before the document is made: the page, the document and reading it again agree", async () => {
    const { agreementId } = await letter();
    const people = { [SIGNERS]: [officer(1), contactOf(2)].map(addedPick), [REPS]: [NEW, officer(1)].map(addedPick) };
    const own = { [staff.company.id]: { [templateId]: { agreementId, people } } };
    const { documents, problems } = await openSetupDocuments(staff.ctx, { templateIds: [templateId], companyId: staff.company.id, open: [templateId], own });
    expect(problems).toEqual([]);
    const opened = documents[0]!.live;
    expect([keys(opened, SIGNERS), keys(opened, REPS)]).toEqual([[officer(1), contactOf(2)], [NEW, officer(1)]]);
    expect(peopleOrder(opened.state, REPS)).toEqual([NEW, officer(1)]);
    const shown = type(opened, REPS, NEW, { name: "ZZ Newcomer", role: "Clerk", email: "zz.new@example.com" });
    const { batchId, items } = await startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], fillDefaults: true, own });
    expect(await generateBatchItem(staff.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(shown) })).toMatchObject({ status: "GENERATED" });
    const made = checkLiveJson(await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } }));
    expect([keys(made, SIGNERS), keys(made, REPS)]).toEqual([[officer(1), contactOf(2)], [NEW, officer(1)]]);
    expect(made.state.people[REPS]![0]!.fields).toMatchObject({ name: { value: "ZZ Newcomer" }, email: { value: "zz.new@example.com" } });
  }, 60_000);

  // GF7 beside GF3: a field somebody made, asked for each signer and each representative.
  it("keep what was answered about each person with them: before it is made, in a draft opened again, moved, off and on, and when the agreement is read again", async () => {
    const LAST = LETTER.content!.at(-1)!;
    const contentJson = { type: "doc", attrs: { fields: [{ key: "item.zz_share", label: "Shares held", type: "text" }, { key: "item.zz_note", label: "Remark", type: "text", optional: true }, { key: "item.zz_sum", label: "Sum", type: "currency", optional: true }] }, content: [
      LETTER.content![0]!,
      section("accept", { repeat: "signers" }, line("Signed by {{signer.name}} with {{item.zz_share}}.{{item.zz_note}}")),
      { ...LAST, content: [line("Represented by {{authorisedRepresentative.name}} with {{item.zz_share}}. {{item.zz_sum}}")] },
    ] };
    const other = (await db.documentTemplate.create({ data: { workspaceId: staff.workspaceId, name: "ZZ UX TEST Shares", category: "CONTRACT", compositionType: "SERVICE_AGREEMENT", content: "<p>ZZ</p>", contentJson: contentJson as unknown as Prisma.InputJsonObject, placeholders: [], createdById: staff.userId } })).id;
    const one = await letter({ templateId: other });
    const say = (live: LiveDocument, list: string, key: string, words: string) => type(live, list, key, { "item.zz_share": words });
    // Before it is made: the page, its draft opened again, and what is made.
    const page = makeSetupPage(staff.ctx, staff.company.id, other, { own: { [staff.company.id]: { [other]: { agreementId: one.agreementId } } } });
    await page.read();
    expect(page.company.problems).toEqual([]);
    expect(blankKeys(page.live)).toEqual(["item.zz_share"]);
    page.edit(say(say(say(page.live, SIGNERS, officer(0), "ten"), SIGNERS, officer(1), "twenty"), REPS, officer(1), "thirty"));
    await page.reload();
    expect(blankKeys(page.live)).toEqual([]);
    // An amount with words in it is told with the person, as in the company's own lists.
    page.edit(type(page.live, REPS, officer(1), { "item.zz_sum": "ZZ much" }));
    await page.reload();
    expect(page.company.problems).toEqual([expect.objectContaining({ templateId: other, key: [REPS, officer(1), "zz_sum"].join("\n") })]);
    page.edit(type(page.live, REPS, officer(1), { "item.zz_sum": "1200" }));
    await page.reload();
    expect(page.company.problems).toEqual([]);
    page.edit(arrangePeople(page.live, SIGNERS, [officer(1), officer(0)]));
    await page.reload();
    expect(page.live.state.people[REPS]![0]!.fields["item.zz_sum"]!.value).toBe("1,200.00");
    const said = (live: LiveDocument, list: string) => live.state.people[list]!.map((person) => [person.key, person.fields["item.zz_share"]!.value]);
    expect([said(page.live, SIGNERS), said(page.live, REPS)]).toEqual([[[officer(1), "twenty"], [officer(0), "ten"]], [[officer(1), "thirty"]]]);
    page.edit(removePerson(page.live, SIGNERS, officer(1)));
    await page.reload();
    expect(said(page.live, SIGNERS)).toEqual([[officer(0), "ten"]]);
    // In the letter.
    const joined = await one.pick(SIGNERS, contactOf(2));
    await one.save((live) => arrangePeople(say(say(say(addPerson(live, SIGNERS, joined), SIGNERS, officer(0), "ten"), SIGNERS, contactOf(2), "forty"), REPS, officer(1), "thirty"), SIGNERS, [contactOf(2), officer(1), officer(0)]));
    const after = await one.stored();
    expect(after.text).toContain("Signed by ZZ Chew with forty.");
    expect(after.text).toContain("Represented by ZZ Bala with thirty.");
    expect(blankKeys(after)).toEqual(["item.zz_share"]);
    const again = await generateEngagementLetter(staff.ctx, { agreementId: one.agreementId });
    expect(again.missing).toEqual(["item.zz_share"]);
    await one.save((live) => {
      const off = removePerson(live, SIGNERS, contactOf(2));
      expect(said(off, SIGNERS)).toEqual([[officer(1), ""], [officer(0), "ten"]]);
      return say(arrangePeople(addPerson(off, SIGNERS, joined), SIGNERS, peopleOrder(live.state, SIGNERS)), SIGNERS, officer(1), "twenty");
    });
    const last = await one.stored();
    expect([said(last, SIGNERS), said(last, REPS)]).toEqual([[[contactOf(2), "forty"], [officer(1), "twenty"], [officer(0), "ten"]], [[officer(1), "thirty"]]]);
    expect(last.text).toContain("Signed by ZZ Chew with forty. Signed by ZZ Bala with twenty. Signed by ZZ Ang with ten. Represented by ZZ Bala with thirty.");
  }, 60_000);

  it("takes somebody who is only typed in these two lists alone", async () => {
    const own = { [staff.company.id]: { [templateId]: { people: { "repeat.directors": [addedPick(NEW)] } } } };
    await expect(startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], own })).rejects.toThrow("no longer available");
  });
});
