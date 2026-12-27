// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import { liveSignPlaces } from "@/lib/live-doc/live-sign-places";
import { openPoints } from "@/lib/live-doc/open-points";
import { forgetPerson } from "@/lib/live-doc/people/forget-person";
import { isFromCompany } from "@/lib/live-doc/people/is-from-company";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { whoSigns } from "@/lib/templates/signatures/who-signs";
import { livePeopleLists } from "@/app/(staff)/documents/_live/_lib/live-people-lists";
import { resolveGeneratedSource } from "@/server/esigning/resolve-generated-source";
import { ensureGeneratedPdf } from "@/server/generation/ensure-generated-pdf";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { newPersonRow } from "@/server/generation/people/new-person-row";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { planSigners } from "@/server/generation/signing/plan-signers";
import { makeLiveExample } from "../helpers/make-live-example";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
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
import { loadAgreement } from "@/server/agreements/load-agreement";
import { onEnvelopeCompleted } from "@/server/agreements/on-envelope-completed";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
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
    section("reps", { repeat: "authorisedRepresentatives" }, line("Represented by {{authorisedRepresentative.name}}, {{authorisedRepresentative.role}}, {{authorisedRepresentative.email}}{{authorisedRepresentative.phoneAfterEmail}}."), { type: "oakSignature", attrs: { role: "", fields: ["signature"] } }),
  ],
};

describe.skipIf(!existsSync(chromePath()))("who is asked to sign a service agreement (integration)", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let templateId = "";
  let variantId = "";
  const officers: { id: string; name: string; contactId: string | null }[] = [];
  const officer = (at: number) => "officer:" + officers[at]!.id;
  const contactOf = (at: number) => "contact:" + officers[at]!.contactId!;

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("agr-signers", GRANTS);
    const { workspaceId } = staff;
    const contact = async (fullName: string, email: string | null) => {
      const { id } = await db.contact.create({ data: { workspaceId, contactType: "INDIVIDUAL", fullName } });
      if (email) await db.contactDetail.create({ data: { workspaceId, contactId: id, detailType: "EMAIL", value: email } });
      return id;
    };
    for (const name of ["ZZ Ang", "ZZ Bala", "ZZ Chew", "ZZ Dara"]) officers.push(await db.companyOfficer.create({ data: { workspaceId, companyId: staff.company.id, role: "DIRECTOR", name, contactId: await contact(name, name === "ZZ Dara" ? null : name.toLowerCase().replace(" ", ".") + "@example.com"), isCurrent: true } }));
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
  // Somebody put at the end of a list, as the page does it: the list is the letter's own from then on.
  const add = (live: LiveDocument, list: string, person: LivePerson): LiveDocument => arrangePeople(addPerson(live, list, person), list, [...new Set([...peopleOrder(live.state, list), personRecordKey(person.key)])]);
  // Whom an envelope asks to sign, as it lists them.
  const asked = async (envelopeId: string) => (await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] })).map(({ name, email }) => [name, email]);

  const finalOf = (documentId: string) => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });

  // P1 of the review: such a letter went out before, and must still.
  it("a representative without an email and a phone number holds up neither the letter nor its envelope", async () => {
    const one = await letter({ representativeOfficerIds: [officers[3]!.id] });
    const live = await one.stored();
    expect(live.text).toContain("Represented by ZZ Dara, Director, .");
    expect([blankKeys(live), openPoints(live)]).toMatchObject([[], { blanks: 0, needs: [] }]);
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId: one.agreementId });
    expect((await finalOf(one.documentId)).status).toBe("FINALIZED");
    expect(await asked(envelopeId)).toEqual([["ZZ Ang", "zz.ang@example.com"], ["ZZ Bala", "zz.bala@example.com"], ["ZZ Dara", null]]);
  }, 60_000);

  it("a letter with a blank sends the person to the letter, not to the agreement", async () => {
    const one = await letter();
    const added = await one.pick(REPS, NEW);
    await one.save((live) => type(add(live, REPS, added), REPS, NEW, { name: "ZZ Newcomer" }));
    const failed = sendAgreementForSigning(staff.ctx, { agreementId: one.agreementId });
    await expect(failed).rejects.toThrow("Open the letter and fill them in");
    await expect(failed).rejects.not.toThrow("Fix the agreement");
  }, 60_000);

  // P5 of the review.
  it("one who has left the company is named and nothing is sent, until they are taken out or added again from the contacts as a person of their own", async () => {
    for (const key of [officer(2), contactOf(2)]) {
      await db.companyOfficer.update({ where: { id: officers[2]!.id }, data: { isCurrent: true, cessationDate: null } });
      const one = await letter({ signerOfficerIds: [officers[0]!.id] });
      const chew = await one.pick(SIGNERS, key);
      await one.save((live) => add(live, SIGNERS, chew));
      await finaliseGeneratedDocument(staff.ctx, { documentId: one.documentId, revision: (await finalOf(one.documentId)).revision });
      await ensureGeneratedPdf(staff.ctx, one.documentId);
      expect(await resolveGeneratedSource(staff.ctx, one.documentId)).toMatchObject({ generatedDocumentId: one.documentId });
      await db.companyOfficer.update({ where: { id: officers[2]!.id }, data: { isCurrent: false, cessationDate: new Date("2026-12-01") } });
      const told = "ZZ Chew is no longer on the company’s record, so ";
      await expect(sendAgreementForSigning(staff.ctx, { agreementId: one.agreementId })).rejects.toThrow(told);
      // From the document's own page too.
      await expect(resolveGeneratedSource(staff.ctx, one.documentId)).rejects.toThrow(told);
      expect(await db.esigningEnvelope.count({ where: { documents: { some: { generatedDocumentId: one.documentId } } } })).toBe(0);
      await db.generatedDocument.update({ where: { id: one.documentId }, data: { status: "DRAFT" } });
      const again = await one.pick(SIGNERS, contactOf(2));
      expect(isFromCompany(again)).toBe(false);
      await one.save((live) => add(key === contactOf(2) ? forgetPerson(live, SIGNERS, key) : removePerson(live, SIGNERS, key), SIGNERS, again));
      await one.save((live) => type(live, SIGNERS, contactOf(2), { role: "Adviser" }));
      const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId: one.agreementId });
      expect(await asked(envelopeId)).toEqual([["ZZ Ang", "zz.ang@example.com"], ["ZZ Chew", "zz.chew@example.com"], ["ZZ Bala", "zz.bala@example.com"]]);
    }
  }, 120_000);

  it("one who has left stops the envelope of a batch too, before anything is finalised", async () => {
    await db.companyOfficer.update({ where: { id: officers[2]!.id }, data: { isCurrent: true, cessationDate: null } });
    const { agreementId } = await letter();
    const { batchId, items } = await startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], fillDefaults: true, own: { [staff.company.id]: { [templateId]: { agreementId, people: { [SIGNERS]: [addedPick(officer(0)), addedPick(officer(2))] } } } } });
    const { itemId, documentId } = items[0]!;
    expect(await generateBatchItem(staff.ctx, { batchId, itemId })).toMatchObject({ status: "GENERATED" });
    await db.companyOfficer.update({ where: { id: officers[2]!.id }, data: { isCurrent: false, cessationDate: new Date("2026-12-01") } });
    await expect(makeBatchEnvelope(staff.ctx, { batchId, companyId: staff.company.id, documentIds: [documentId], seal: { documents: {}, signers: null } })).rejects.toThrow("ZZ Chew is no longer on the company’s record");
    expect((await finalOf(documentId)).status).toBe("DRAFT");
  }, 60_000);

  // Regression (second walk, A): "Prepare for signing" made a second letter and a second envelope for an agreement whose letter had been made in Generate documents.
  it("a letter made in Generate documents counts as the agreement's: its envelope is gone on with, of several one is chosen, and signing it leaves the agreement a draft", async () => {
    const { agreementId, generatedDocumentId } = await createAgreementDraft(staff.ctx, body());
    const make = async () => {
      const { batchId, items } = await startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], fillDefaults: true, own: { [staff.company.id]: { [templateId]: { agreementId } } } });
      expect(await generateBatchItem(staff.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
      return items[0]!.documentId;
    };
    const stands = async () => (await listAgreementDocuments(staff.ctx, agreementId)).map(({ id, isLetter, envelope }) => [id, isLetter, envelope?.where ?? null]);
    const first = await make();
    expect(await stands()).toEqual([[first, true, null]]);
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId });
    expect(await stands()).toEqual([[first, true, "In a draft envelope"]]);
    expect((await asked(envelopeId)).map(([name]) => name)).toEqual(["ZZ Ang", "ZZ Bala"]);
    expect(await sendAgreementForSigning(staff.ctx, { agreementId })).toEqual({ envelopeId });
    expect((await finalOf(generatedDocumentId)).content).toBe("");

    const second = await make();
    await expect(sendAgreementForSigning(staff.ctx, { agreementId })).rejects.toThrow("Choose what is to be signed");
    await expect(sendAgreementForSigning(staff.ctx, { agreementId, letterId: "zz-none" })).rejects.toThrow("Choose what is to be signed");
    expect(await sendAgreementForSigning(staff.ctx, { agreementId, letterId: first })).toEqual({ envelopeId });
    const other = await sendAgreementForSigning(staff.ctx, { agreementId, letterId: second });
    expect(other.envelopeId).not.toBe(envelopeId);
    expect(await db.esigningEnvelopeDocument.count({ where: { generatedDocumentId: { in: [first, second, generatedDocumentId] } } })).toBe(2);

    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
    expect(await stands()).toEqual([[second, true, "In a draft envelope"], [first, true, "Out for signing"]]);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
    expect((await stands())[1]).toEqual([first, true, "Signed"]);
    expect(await onEnvelopeCompleted(staff.ctx, envelopeId)).toEqual({ agreementId: null, activated: false });
    expect(await loadAgreement(staff.ctx, agreementId)).toMatchObject({ status: "DRAFT", signedAt: null, letterSigned: false });
  }, 90_000);

  it("the same person is refused a second time in one list: by their post, as a contact, or typed with the same email", async () => {
    await db.companyOfficer.update({ where: { id: officers[2]!.id }, data: { isCurrent: true, cessationDate: null } });
    const one = await letter();
    const ang = await one.pick(SIGNERS, contactOf(0));
    await expect(one.save((live) => add(live, SIGNERS, ang))).rejects.toThrow("ZZ Ang is in the list twice");
    const typed = await one.pick(SIGNERS, NEW);
    const withEmail = (email: string) => one.save((live) => type(add(live, SIGNERS, typed), SIGNERS, NEW, { name: "ZZ Somebody", role: "Clerk", email }));
    await expect(withEmail("ZZ.Ang@example.com")).rejects.toThrow("is in the list twice");
    await withEmail("zz.other@example.com");
    // Before it is made, the list has them once.
    const people = { [SIGNERS]: [officer(1), contactOf(0), officer(0), contactOf(1)].map(addedPick) };
    const { documents } = await openSetupDocuments(staff.ctx, { templateIds: [templateId], companyId: staff.company.id, open: [templateId], own: { [staff.company.id]: { [templateId]: { agreementId: one.agreementId, people } } } });
    expect(keys(documents[0]!.live, SIGNERS)).toEqual([officer(1), contactOf(0)]);
  }, 60_000);

  // Finding 3 of the review: the page said a representative does not sign, the planner said they do, and the agreement left them out.
  it("are those with a place to sign in the letter: the page, the planner and the paper agree, with and without specimens, whichever lists they are in", async () => {
    const W = { signers: officer(0), reps: officer(1), both: officer(2) };
    const names: Record<string, string> = { [officer(0)]: "ZZ Ang", [officer(1)]: "ZZ Bala", [officer(2)]: "ZZ Chew" };
    const row = (head: string, key: string) => ({ key, values: { ...newPersonRow(head, key).values, [head + ".name"]: names[key]!, [head + ".role"]: "Director" } });
    for (const specimen of [true, false]) {
      const template = specimen ? LETTER : { ...LETTER, content: LETTER.content!.map((one) => (one.attrs!.id === "reps" ? { ...one, content: one.content!.slice(0, 1) } : one)) };
      await fc.assert(fc.asyncProperty(fc.uniqueArray(fc.constantFrom(...Object.values(W))), fc.uniqueArray(fc.constantFrom(...Object.values(W))), async (signers, reps) => {
        const live = makeLiveExample(template, { [SIGNERS]: signers.map((key) => row("signer", key)), [REPS]: reps.map((key) => row("authorisedRepresentative", key)) });
        const expected = [...new Set([...signers, ...(specimen ? reps : [])])];
        const marks = linkSignMarks(renderLiveHtml(live)).marks.map(({ mark }) => mark);
        const told = whoSigns(liveSignPlaces(live));
        expect([...told]).toEqual(expected);
        expect([...whoSigns(marks)]).toEqual(expected);
        const plan = await planSigners(staff.ctx, { companyId: staff.company.id, documents: [{ id: "zz", marks }] });
        expect(plan.signers.map(({ name }) => name)).toEqual(expected.map((key) => names[key]));
        const card = (list: string) => livePeopleLists(live.state, {}, null, told).find((one) => one.list === list)!.subtitle;
        expect(card(SIGNERS)).toContain("signs in e-signing");
        expect(card(REPS)).toContain(specimen ? "They also sign their specimen signature." : "This does not change who signs.");
      }), { numRuns: 25 });
    }
  }, 120_000);
});
