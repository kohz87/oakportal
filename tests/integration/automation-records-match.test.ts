import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";

// UPDATE_RECORDS_FROM_RESPONSE: how the response is matched to contacts and companies. All names and numbers are made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label);
  workspaces.push(fx.workspaceId);
  return fx;
}

function stepFor(fx: { workspaceId: string; staff: { userId: string }; formId: string }, subjectId: string, config: Record<string, unknown>) {
  return claimedRecordStep({
    workspaceId: fx.workspaceId,
    ownerId: fx.staff.userId,
    trigger: "FORM_SUBMITTED",
    formId: fx.formId,
    subjectId,
    actionType: "UPDATE_RECORDS_FROM_RESPONSE",
    config,
  });
}

describe("matching the contact", () => {
  it("links the one contact whose email is the respondent's, ignoring case", async () => {
    const fx = await setup("rec-email");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Mei Ling Tan", email: "zz.mei@example.invalid" });
    const response = await fx.addResponse({ respondentEmail: "ZZ.Mei@example.invalid", answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const made = await stepFor(fx, response.id, {});

    const out = await runUpdateRecordsStep(made.adapterInput);

    expect(out).toEqual({ outputKind: "proposal", outputRef: proposal.id });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(contact.id);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "INTAKE_LINKED", resourceId: proposal.id } })).toBe(1);
  });

  it("links by ID number when the settings ask for it, and not by email alone", async () => {
    const fx = await setup("rec-id");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Wei Ming Lim", idNumber: "S1234567D" });
    const response = await fx.addResponse({
      respondentEmail: null,
      answers: { nric: buildIdNumberValue("S1234567D") },
      metadata: { idNumberMatch: { fieldKey: "nric", hash: hashIdNumber("S1234567D") } },
    });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });

    const emailOnly = await stepFor(fx, response.id, { contactMatch: "email" });
    await runUpdateRecordsStep(emailOnly.adapterInput);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBeNull();

    const byId = await stepFor(fx, response.id, { contactMatch: "email_or_id" });
    await runUpdateRecordsStep(byId.adapterInput);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(contact.id);
  });

  it("refuses to pick when two contacts match, and names the reason in plain words", async () => {
    const fx = await setup("rec-two");
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Contact one", email: "zz.two@example.invalid" });
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Contact two", email: "zz.two@example.invalid" });
    const response = await fx.addResponse({ respondentEmail: "zz.two@example.invalid", answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const made = await stepFor(fx, response.id, {});

    const failure = runUpdateRecordsStep(made.adapterInput);
    await expect(failure).rejects.toBeInstanceOf(ValidationError);
    await expect(failure).rejects.toThrow("2 contacts match this response by email; link one in intake.");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBeNull();
  });

  it("proposes a new contact for a person to accept when none matches, with no contact written", async () => {
    const fx = await setup("rec-new");
    const response = await fx.addResponse({ respondentName: "ZZ UX TEST Ah Hock Lee", respondentEmail: "zz.hock@example.invalid", answers: {} });
    const made = await stepFor(fx, response.id, { proposeNewContact: true });

    const out = await runUpdateRecordsStep(made.adapterInput);

    const proposal = await db.proposal.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(proposal).toMatchObject({ source: "AUTOMATION", sourceKind: "AUTOMATION", sourceName: made.automationName, sourceRef: response.id, contactId: null });
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id }, orderBy: { fieldKey: "asc" } });
    expect(fields.map((field) => [field.fieldKey, field.incomingValue])).toEqual([
      ["newContact.email", "zz.hock@example.invalid"],
      ["newContact.fullName", "ZZ UX TEST Ah Hock Lee"],
    ]);
    expect(await db.contact.count({ where: { workspaceId: fx.workspaceId, fullName: "ZZ UX TEST Ah Hock Lee" } })).toBe(0);
  });

  it("makes no proposal when there is no name to propose a contact with", async () => {
    const fx = await setup("rec-noname");
    const response = await fx.addResponse({ respondentName: null, respondentEmail: null, answers: {} });
    const made = await stepFor(fx, response.id, { proposeNewContact: true });

    expect(await runUpdateRecordsStep(made.adapterInput)).toEqual({ outputKind: "none", outputRef: response.id });
    expect(await db.proposal.count({ where: { workspaceId: fx.workspaceId, sourceRef: response.id } })).toBe(0);
  });
});

describe("finding the company", () => {
  it("takes the company the form was started from", async () => {
    const fx = await setup("rec-co-draft");
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Draft Pte Ltd");
    const response = await fx.addResponse({ companyId: company.id, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const made = await stepFor(fx, response.id, { companyFrom: "draft" });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).companyId).toBe(company.id);
  });

  it("takes the company of the matched contact when it has exactly one", async () => {
    const fx = await setup("rec-co-contact");
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Contact Co Pte Ltd");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Director", email: "zz.director@example.invalid" });
    await db.companyContact.create({ data: { workspaceId: fx.workspaceId, companyId: company.id, contactId: contact.id, relationship: "Director" } });
    const response = await fx.addResponse({ respondentEmail: "zz.director@example.invalid", answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const made = await stepFor(fx, response.id, { companyFrom: "contact" });

    await runUpdateRecordsStep(made.adapterInput);

    const after = await db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
    expect(after.contactId).toBe(contact.id);
    expect(after.companyId).toBe(company.id);
  });

  it("takes the company whose UEN is in the named answer, and links none when the UEN is unknown", async () => {
    const fx = await setup("rec-co-answer");
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Answer Co Pte Ltd", "ZZUXANSWER01");
    const response = await fx.addResponse({ answers: { company_uen: " zzuxanswer01 " } });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    await runUpdateRecordsStep((await stepFor(fx, response.id, { companyFrom: "answer:company_uen" })).adapterInput);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).companyId).toBe(company.id);

    const other = await fx.addResponse({ answers: { company_uen: "ZZUX-NOT-HERE" } });
    const otherProposal = await makeFormProposal(fx.workspaceId, other.id, { rows: [] });
    await runUpdateRecordsStep((await stepFor(fx, other.id, { companyFrom: "answer:company_uen" })).adapterInput);
    expect((await db.proposal.findFirstOrThrow({ where: { id: otherProposal.id } })).companyId).toBeNull();
  });
});
