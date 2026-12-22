import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { addMember } from "./helpers/add-member";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// Whose records an automation may fill in: only the side of the item its own run linked (C review 1, findings 3, 5 and 8). All data is made up.
const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

const EMAIL = "zz.links@example.invalid";
const nationality = { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" };
const ssic = { fieldKey: "company.primarySsicCode", label: "Main industry code", currentValue: null, incomingValue: "62010" };

describe("filling in the company link does not make the contact the run's own (finding 3)", () => {
  it("leaves a contact a person linked untouched, and fills the company the run linked", async () => {
    const fx = await setup("link-person");
    const chosen = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Person Chose", nationality: null });
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Link Co Pte Ltd", "ZZUXLINK01");
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: { company_uen: "ZZUXLINK01" } });
    await makeFormProposal(fx.workspaceId, response.id, { contactId: chosen.id, rows: [nationality, ssic] });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { companyFrom: "answer:company_uen", autoApply: "fill_blank" })).adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: chosen.id } })).nationality).toBeNull();
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("62010");
  });

  it("leaves the contact of an own-link response untouched when the company comes from that contact", async () => {
    const fx = await setup("link-own");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Own Link", email: EMAIL, nationality: null });
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Own Co Pte Ltd");
    await db.companyContact.create({ data: { workspaceId: fx.workspaceId, companyId: company.id, contactId: contact.id, relationship: "Director" } });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { contactId: contact.id, rows: [nationality, ssic] });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { companyFrom: "contact", autoApply: "fill_blank" })).adapterInput);

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).companyId).toBe(company.id);
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBeNull();
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("62010");
  });
});

describe("an item that already has its contact", () => {
  it("is offered no new contact, so it can be applied (finding 5)", async () => {
    const fx = await setup("link-nonew");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Has Contact", nationality: null });
    const response = await fx.addResponse({ respondentName: "ZZ UX TEST Has Contact", respondentEmail: "zz.other@example.invalid", answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { contactId: contact.id, rows: [nationality] });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { proposeNewContact: true })).adapterInput);

    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id } });
    expect(fields.map((field) => field.fieldKey)).toEqual(["contact.nationality"]);
    const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["contacts", "READ"], ["contacts", "UPDATE"]]);
    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: fields.map((field) => field.id) });
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Singaporean");
  });

  it("is not stopped because two contacts share the email (finding 8)", async () => {
    const fx = await setup("link-shared");
    const own = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Family one", email: EMAIL });
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Family two", email: EMAIL });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { contactId: own.id, rows: [nationality] });

    const out = await runUpdateRecordsStep((await stepFor(fx, response.id, {})).adapterInput);

    expect(out).toEqual({ outputKind: "proposal", outputRef: proposal.id });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(own.id);
  });

  it("still gets its contact linked when the company is taken (finding 8)", async () => {
    const fx = await setup("link-half");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Half", email: EMAIL });
    const draft = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Draft Side Pte Ltd");
    await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Answer Side Pte Ltd", "ZZUXHALF02");
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: { company_uen: "ZZUXHALF02" } });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { companyId: draft.id, rows: [nationality] });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { companyFrom: "answer:company_uen" })).adapterInput);

    expect(await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).toMatchObject({ contactId: contact.id, companyId: draft.id });
  });
});
