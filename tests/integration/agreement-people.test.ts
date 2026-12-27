import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { OfficerRole, PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { findLetterAgreement } from "@/server/agreements/find-letter-agreement";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { loadAgreementEnvelope } from "@/server/agreements/load-agreement-envelope";
import { loadReplaceChoices } from "@/server/agreements/load-replace-choices";
import { loadWhoSignsAgreement } from "@/server/agreements/load-who-signs-agreement";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS = ["billing:CREATE", "billing:READ", "billing:UPDATE", "services:READ", "catalog:READ", "companies:READ", "contacts:READ", "templates:READ", "generation:CREATE", "generation:READ", "generation:UPDATE", "vault:CREATE", "vault:READ", "esigning:CREATE", "esigning:READ", "esigning:UPDATE"].map((one) => one.split(":") as [string, PermissionAction]);
const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const LETTER = {
  type: "doc",
  content: [
    { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Signers", "required"), repeat: "signers" }, content: [line("Signed by {{signer.name}}, {{signer.role}}."), { type: "oakSignature", attrs: { role: "{{signer.role}}", fields: ["signature", "name"] } }] },
    { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Representatives", "required"), repeat: "authorisedRepresentatives" }, content: [line("For the client {{authorisedRepresentative.name}}, {{authorisedRepresentative.email}}."), { type: "oakSignature", attrs: { role: "", fields: ["signature"] } }] },
  ],
};

describe("the people of a service agreement (integration)", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let noContacts: Ctx;
  let templateId = "";
  let variantId = "";
  let ang = "";
  let bala = "";
  let adviser = "";
  let postless = "";
  const contact = async (fullName: string) => {
    const { id } = await db.contact.create({ data: { workspaceId: staff.workspaceId, contactType: "INDIVIDUAL", fullName } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: id, detailType: "EMAIL", value: fullName.toLowerCase().replace(" ", ".") + "@example.com" } });
    return id;
  };
  const post = async (name: string, role: OfficerRole, contactId: string | null) => (await db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, role, name, contactId, isCurrent: true } })).id;

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("agr-people", GRANTS);
    const { workspaceId, userId } = staff;
    noContacts = { ...staff.ctx, roleId: (await makeRole(workspaceId, GRANTS.filter(([resource]) => resource !== "contacts"))).id };
    const angContact = await contact("ZZ Ang");
    await post("ZZ Ang", "SECRETARY", angContact);
    ang = await post("ZZ Ang", "NOMINEE_DIRECTOR", angContact);
    bala = await post("ZZ Bala", "DIRECTOR", await contact("ZZ Bala"));
    const linked = await contact("ZZ Adviser");
    await db.companyContact.create({ data: { workspaceId, companyId: staff.company.id, contactId: linked, relationship: "Adviser" } });
    adviser = "contact:" + linked;
    postless = "contact:" + (await contact("ZZ Friend"));
    variantId = (await makeServiceCatalog(workspaceId)).variant.id;
    const partial = await db.templatePartial.create({ data: { workspaceId, name: "ZZ_SOW", content: "<p>ZZ Scope.</p>", placeholders: [], category: "AGREEMENT", createdById: userId } });
    await db.serviceVariant.update({ where: { id: variantId }, data: { sowPartialId: partial.id } });
    await db.serviceVariantFeeTemplate.create({ data: { workspaceId, variantId, description: "ZZ Yearly fee", defaultAmountCents: BigInt(1000), billingFrequency: "ANNUALLY" } });
    templateId = (await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Letter", category: "CONTRACT", compositionType: "SERVICE_AGREEMENT", content: "<p>ZZ</p>", contentJson: LETTER, placeholders: [], createdById: userId } })).id;
  }, 60_000);
  afterAll(async () => {
    if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  });

  const body = (representativeOfficerIds: string[], signerOfficerIds: string[]) => ({
    primaryCompanyId: staff.company.id, relatedCompanyIds: [], templateId, agreementDate: "2026-11-25", effectiveDate: "2026-12-01", termMonths: 12, representativeOfficerIds, signerOfficerIds,
    items: [{ serviceVariantId: variantId, entityCompanyIds: [staff.company.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
  });
  const people = async (agreementId: string) => {
    const view = await loadAgreement(staff.ctx, agreementId);
    return loadWhoSignsAgreement(staff.ctx, view, await loadAgreementEnvelope(staff.ctx, view.generatedDocumentId));
  };
  const asked = async (envelopeId: string) => (await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER" } })).map(({ name }) => name).sort();

  // Regression: the page listed only the signers who are representatives too, and said "None" while five had links.
  it("the page names exactly whom sending asks to sign, before it is sent and after, whoever represents the client", async () => {
    const some = fc.uniqueArray(fc.constantFrom("ang", "bala", "adviser"), { minLength: 1 });
    await fc.assert(fc.asyncProperty(some, some, async (reps, signers) => {
      const ids: Record<string, string> = { ang, bala, adviser };
      const { agreementId } = await createAgreementDraft(staff.ctx, body(reps.map((one) => ids[one]!), signers.map((one) => ids[one]!)));
      const names = (list: string[]) => list.map((one) => "ZZ " + one[0]!.toUpperCase() + one.slice(1)).sort();
      // Nothing is made yet: those chosen.
      expect((await people(agreementId)).signers.sort()).toEqual(names(signers));
      await generateEngagementLetter(staff.ctx, { agreementId });
      const before = await people(agreementId);
      const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId });
      expect(await asked(envelopeId)).toEqual(names([...new Set([...signers, ...reps])]));
      expect([...before.signers].sort()).toEqual(await asked(envelopeId));
      expect((await people(agreementId)).signers.sort()).toEqual(await asked(envelopeId));
      expect(before.representatives.map(({ name }) => name).sort()).toEqual(names(reps));
    }), { numRuns: 6 });
  }, 180_000);

  // Regression: each post of a person was a line of its own, with the post raw.
  it("the form lists each person once, by the directorship they hold, with all their posts in words", async () => {
    const options = await listAgreementFormOptions(staff.ctx, staff.company.id);
    expect(options.officers.map(({ id, name }) => [id, name]).sort()).toEqual([[ang, "ZZ Ang"], [bala, "ZZ Bala"]].sort());
    expect(options.officers.find(({ id }) => id === ang)!.role).toMatch(/^Nominee director, secretary$/i);
    expect(options.canPickContacts).toBe(true);
    expect((await listAgreementFormOptions(noContacts, staff.company.id)).canPickContacts).toBe(false);
  });

  it("somebody from the contacts has the post their link to the company says, or none, needs the right to read contacts, and may stay when the agreement is saved without it", async () => {
    await expect(createAgreementDraft(noContacts, body([ang], [adviser]))).rejects.toThrow(/permission/i);
    const { agreementId, generatedDocumentId } = await createAgreementDraft(staff.ctx, body([ang], [adviser]));
    await updateAgreementDraft(noContacts, { ...body([ang], [adviser]), agreementId });
    await expect(updateAgreementDraft(noContacts, { ...body([ang], [postless]), agreementId })).rejects.toThrow(/permission/i);
    await expect(updateAgreementDraft(staff.ctx, { ...body([ang], ["contact:zz"]), agreementId })).rejects.toThrow("not there any more");
    await updateAgreementDraft(staff.ctx, { ...body([ang], [adviser, postless]), agreementId });
    await generateEngagementLetter(staff.ctx, { agreementId });
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: generatedDocumentId } });
    const text = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toMatch(/Signed by ZZ Adviser, Adviser\./);
    expect(text).toContain("Signed by ZZ Friend");
    expect(text).not.toMatch(/ZZ Friend, (Director|Contact|Signer|Officer)/i);
  }, 60_000);

  // Regression: every save was refused, even of a fee, with nowhere to choose again, and the letter was rendered without that signer and without a word.
  it("somebody gone since stays, named as gone, while other changes are saved; they can be taken off or replaced, not put in anew, and nothing is sent before", async () => {
    const left = await contact("ZZ Leaver");
    const leaver = "contact:" + left;
    const chan = await post("ZZ Chan", "DIRECTOR", await contact("ZZ Chan"));
    const { agreementId, generatedDocumentId } = await createAgreementDraft(staff.ctx, body([ang, leaver], [chan, leaver]));
    const other = await createAgreementDraft(staff.ctx, body([ang], [bala]));
    const view = () => loadAgreement(staff.ctx, agreementId);
    expect(await loadReplaceChoices(staff.ctx, await view())).toBeNull();
    await generateEngagementLetter(staff.ctx, { agreementId });
    await db.contact.update({ where: { id: left }, data: { deletedAt: new Date() } });
    await db.companyOfficer.update({ where: { id: chan }, data: { isCurrent: false } });

    const before = await view();
    await updateAgreementDraft(noContacts, { ...body([ang, leaver], [chan, leaver]), termMonths: 24, agreementId });
    const after = await view();
    expect(after).toMatchObject({ termMonths: 24, representatives: before.representatives, signerOfficerIds: [chan, leaver] });

    const letter = await generateEngagementLetter(staff.ctx, { agreementId });
    expect(letter.people).toBe("ZZ Leaver is not in the contacts any more. ZZ Chan is not in office any more. Choose who takes their place under Edit draft.");
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: generatedDocumentId } });
    for (const name of ["ZZ Leaver", "ZZ Chan"]) expect(content.replace(/<[^>]+>/g, " ")).toContain("Signed by " + name);
    await expect(sendAgreementForSigning(staff.ctx, { agreementId })).rejects.toThrow();

    const choices = (await loadReplaceChoices(staff.ctx, after))!;
    expect(choices.gone.map(({ name }) => name).sort()).toEqual(["ZZ Chan", "ZZ Leaver"]);
    expect(choices.signers.filter(({ ticked }) => ticked).map(({ id, role }) => [id, role])).toEqual([[leaver, "not in the contacts any more"], [chan, "not in office any more"]]);
    expect(choices.representatives.filter(({ ticked }) => ticked).map(({ id }) => id)).toEqual([ang, leaver]);
    expect(choices.signers.filter(({ ticked }) => !ticked).map(({ id }) => id).sort()).toEqual([ang, bala].sort());

    // Gone is gone: not in another agreement, nor in the other list of this one.
    await expect(updateAgreementDraft(staff.ctx, { ...body([ang], [bala, leaver]), agreementId: other.agreementId })).rejects.toThrow("not there any more");
    await expect(updateAgreementDraft(staff.ctx, { ...body([ang, chan], [chan]), agreementId })).rejects.toThrow("current officers");
    await updateAgreementDraft(staff.ctx, { ...body([ang], [bala, adviser]), agreementId });
    expect(await loadReplaceChoices(staff.ctx, await view())).toBeNull();
    expect((await generateEngagementLetter(staff.ctx, { agreementId })).people).toBe("");
    // Regression: they stayed in the letter, switched off, though nothing was written about them there.
    expect(JSON.stringify((await db.generatedDocument.findUniqueOrThrow({ where: { id: generatedDocumentId }, select: { liveState: true } })).liveState)).not.toMatch(/ZZ (Leaver|Chan)/);
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId });
    expect(await asked(envelopeId)).toEqual(["ZZ Adviser", "ZZ Ang", "ZZ Bala"]);
    await db.companyOfficer.delete({ where: { id: chan } });
  }, 60_000);

  // Regression: the refusal said "director.role" and "zz.unknown".
  it("a letter with blanks is not sent, and its blanks are named in words, one nobody knows as it was typed", async () => {
    const { id } = await db.documentTemplate.create({ data: { workspaceId: staff.workspaceId, name: "ZZ UX TEST Blanks", category: "CONTRACT", compositionType: "SERVICE_AGREEMENT", content: "<p>ZZ</p>", contentJson: { type: "doc", content: [...LETTER.content, { type: "oakSection", attrs: newSectionAttrs("c", "ZZ Blanks", "required"), content: [line("ZZ {{zz_bank}} {{zz.unknown}}")] }] }, placeholders: [], createdById: staff.userId } });
    const { agreementId } = await createAgreementDraft(staff.ctx, { ...body([ang], [bala]), templateId: id });
    const refused = await sendAgreementForSigning(staff.ctx, { agreementId }).catch((err: unknown) => err as { fieldErrors?: unknown });
    expect(refused).toMatchObject({ fieldErrors: { agreement: ["Missing letter detail: Zz bank", "Missing letter detail: “zz.unknown” (not a known field)"] } });
  }, 60_000);

  // Regression: the save failed with a fault of the program when a stored value was no list.
  it("a draft whose stored people are no lists can still be opened and saved", async () => {
    const { agreementId } = await createAgreementDraft(staff.ctx, body([ang], [bala]));
    await db.serviceAgreement.update({ where: { id: agreementId }, data: { authorizedRepresentativeSnapshots: {}, signerContactIds: "zz" } });
    expect(await loadAgreement(staff.ctx, agreementId)).toMatchObject({ representatives: [], signerOfficerIds: [] });
    await updateAgreementDraft(staff.ctx, { ...body([ang], [bala]), agreementId });
    expect((await loadAgreement(staff.ctx, agreementId)).signerOfficerIds).toEqual([bala]);
  }, 60_000);

  // Regression: "Open the letter" stood there before there was one.
  it("there is no letter to open until it is made, and its document leads to the agreement", async () => {
    const { agreementId, generatedDocumentId } = await createAgreementDraft(staff.ctx, body([ang], [bala]));
    expect(await loadAgreement(staff.ctx, agreementId)).toMatchObject({ letterReady: false, letterHasText: false });
    expect(await findLetterAgreement(staff.ctx, generatedDocumentId)).toEqual({ id: agreementId, canOpen: true });
    await generateEngagementLetter(staff.ctx, { agreementId });
    expect(await loadAgreement(staff.ctx, agreementId)).toMatchObject({ letterHasText: true });
  }, 60_000);
});
