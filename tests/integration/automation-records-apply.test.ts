import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { createAutomationProposal } from "@/server/automations/actions/records/create-automation-proposal";
import { writeProposalFields } from "@/server/automations/actions/records/write-proposal-fields";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { linkProposalForAutomation } from "@/server/intake/link-proposal-for-automation";
import { autoApplyProposal } from "@/server/intake/auto-apply-proposal";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { addMember } from "./helpers/add-member";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";

// Automatic changes and retries of UPDATE_RECORDS_FROM_RESPONSE. A new contact is never written by an automation. All data is made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const EMAIL = "zz.apply@example.invalid";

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

describe("auto-apply", () => {
  it("fills the blank allowlisted fields of the matched contact and leaves a filled field for a person", async () => {
    const fx = await setup("apply-on");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Auto One", email: EMAIL, nationality: null, fullAddress: "ZZ 1 Test Road" });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [
        { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" },
        { fieldKey: "contact.fullAddress", label: "Contact address", currentValue: "ZZ 1 Test Road", incomingValue: "ZZ 2 Test Road" },
      ],
    });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    const after = await db.contact.findFirstOrThrow({ where: { id: contact.id } });
    expect(after.nationality).toBe("Singaporean");
    expect(after.fullAddress).toBe("ZZ 1 Test Road");
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id }, orderBy: { fieldKey: "asc" } });
    expect(fields.map((field) => [field.fieldKey, field.decision])).toEqual([
      ["contact.fullAddress", "PENDING"],
      ["contact.nationality", "ACCEPTED"],
    ]);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
  });

  it("changes nothing when auto-apply is off", async () => {
    const fx = await setup("apply-off");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Auto Off", email: EMAIL, nationality: null });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Malaysian" }],
    });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "off" })).adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBeNull();
    expect((await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id } })).decision).toBe("PENDING");
  });

  it("never auto-applies an ID number, a new contact, a vault request, or a company status", async () => {
    const fx = await setup("apply-forbidden");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Auto Forbidden", email: EMAIL });
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Forbidden Pte Ltd");
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      companyId: company.id,
      rows: [
        { fieldKey: "contact.idNumber", label: "Contact ID number", currentValue: null, incomingValue: buildIdNumberValue("S1234567D") },
        { fieldKey: "contact.identificationType", label: "ID type", currentValue: null, incomingValue: "NRIC" },
        { fieldKey: "newContact.fullName", label: "New contact name", currentValue: null, incomingValue: "ZZ UX TEST Newcomer" },
        { fieldKey: "company.status", label: "Status", currentValue: null, incomingValue: "DORMANT" },
      ],
    });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    const after = await db.contact.findFirstOrThrow({ where: { id: contact.id } });
    expect(after.idNumberHash).toBeNull();
    expect(after.identificationType).toBeNull();
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).status).toBe("LIVE");
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id } });
    expect(fields.every((field) => field.decision === "PENDING")).toBe(true);
  });

  it("leaves the company the response was started with to a person, since this run did not link it", async () => {
    const fx = await setup("apply-company");
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Fill Co Pte Ltd");
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Fill Director", email: EMAIL });
    const response = await fx.addResponse({ respondentEmail: EMAIL, companyId: company.id, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      companyId: company.id,
      rows: [{ fieldKey: "company.primarySsicCode", label: "Main industry code", currentValue: null, incomingValue: "62010" }],
    });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBeNull();
    expect((await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id } })).decision).toBe("PENDING");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
  });

  it("fills a blank company field of a company this run linked", async () => {
    const fx = await setup("apply-company-linked");
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Linked Fill Pte Ltd", "ZZUXFILL01");
    const response = await fx.addResponse({ respondentEmail: null, answers: { company_uen: "ZZUXFILL01" } });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "company.primarySsicCode", label: "Main industry code", currentValue: null, incomingValue: "62010" }],
    });

    await runUpdateRecordsStep((await stepFor(fx, response.id, { companyFrom: "answer:company_uen", autoApply: "fill_blank" })).adapterInput);

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("62010");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
  });

  it("does not write again on a retry, even when the record has changed since", async () => {
    const fx = await setup("apply-once");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Auto Once", email: EMAIL, nationality: null });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
    });
    const made = await stepFor(fx, response.id, { autoApply: "fill_blank" });
    await runUpdateRecordsStep(made.adapterInput);
    await db.contact.update({ where: { id: contact.id }, data: { nationality: "Malaysian" } });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Malaysian");
  });

  it("lets a person apply the rest of the item after the automatic part", async () => {
    const fx = await setup("apply-then-person");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Auto Person", email: EMAIL, nationality: null, fullAddress: "ZZ 1 Test Road" });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [
        { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" },
        { fieldKey: "contact.fullAddress", label: "Contact address", currentValue: "ZZ 1 Test Road", incomingValue: "ZZ 2 Test Road" },
      ],
    });
    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    const person = await addMember(fx.workspaceId, [
      ["intake", "APPROVE"],
      ["contacts", "READ"],
      ["contacts", "UPDATE"],
    ]);
    const pending = await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, decision: "PENDING" } });
    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: [pending.id] });

    const after = await db.contact.findFirstOrThrow({ where: { id: contact.id } });
    expect(after).toMatchObject({ nationality: "Singaporean", fullAddress: "ZZ 2 Test Road" });
  });
});

describe("a person has already decided or linked", () => {
  it("succeeds with nothing applied when a person has decided a field", async () => {
    const fx = await setup("apply-decided");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Decided", email: EMAIL, nationality: null });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
    });
    await db.proposalField.updateMany({ where: { proposalId: proposal.id }, data: { decision: "REJECTED" } });

    const out = await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    expect(out).toEqual({ outputKind: "proposalHandled", outputRef: proposal.id });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBeNull();
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBeNull();
  });

  it("leaves a contact a person linked to another one alone", async () => {
    const fx = await setup("apply-taken");
    const matched = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Matched", email: EMAIL, nationality: null });
    const chosen = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Chosen", nationality: null });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      contactId: chosen.id,
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
    });

    const out = await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);

    expect(out).toEqual({ outputKind: "proposal", outputRef: proposal.id });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBe(chosen.id);
    expect((await db.contact.findFirstOrThrow({ where: { id: matched.id } })).nationality).toBeNull();
    expect((await db.contact.findFirstOrThrow({ where: { id: chosen.id } })).nationality).toBeNull();
  });
});

describe("retries after a crash", () => {
  it("makes one item and one link when the crash came between the item and the link", async () => {
    const fx = await setup("retry-link");
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Retry Link", email: EMAIL });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const made = await stepFor(fx, response.id, {});
    // The first try got as far as the item (and its rows) and then stopped before the link.
    const itemId = await createAutomationProposal(made.adapterInput.ctx, {
      automationName: made.automationName,
      effectKey: made.adapterInput.effectKey,
      claim: made.adapterInput.claim,
      subjectId: response.id,
      resource: "forms",
      title: "Response from ZZ UX TEST Retry Link",
      companyId: null,
      contactId: null,
    });
    await writeProposalFields(made.adapterInput.ctx, {
      proposalId: itemId,
      effectKey: made.adapterInput.effectKey,
      claim: made.adapterInput.claim,
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
    });

    await runUpdateRecordsStep(made.adapterInput);
    await runUpdateRecordsStep(made.adapterInput);

    expect(itemId).toBe(idForEffect(made.adapterInput.effectKey, "proposal"));
    expect(await db.proposal.count({ where: { workspaceId: fx.workspaceId, sourceRef: response.id } })).toBe(1);
    expect((await db.proposal.findFirstOrThrow({ where: { id: itemId } })).contactId).toBe(contact.id);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "INTAKE_LINKED", resourceId: itemId } })).toBe(1);
    expect(await db.proposalField.count({ where: { proposalId: itemId } })).toBe(1);
  });

  it("makes one new-contact item and one set of fields however many times the step runs", async () => {
    const fx = await setup("retry-new");
    const response = await fx.addResponse({
      respondentName: "ZZ UX TEST Retry New",
      respondentEmail: "zz.retry.new@example.invalid",
      answers: { nric: buildIdNumberValue("S1234567D") },
      metadata: { idNumberMatch: { fieldKey: "nric", hash: hashIdNumber("S1234567D") } },
    });
    const made = await stepFor(fx, response.id, { proposeNewContact: true });

    await runUpdateRecordsStep(made.adapterInput);
    await runUpdateRecordsStep(made.adapterInput);
    await runUpdateRecordsStep(made.adapterInput);

    expect(await db.proposal.count({ where: { workspaceId: fx.workspaceId, sourceRef: response.id } })).toBe(1);
    const fields = await db.proposalField.findMany({ where: { proposalId: idForEffect(made.adapterInput.effectKey, "proposal") } });
    expect(fields.map((field) => field.fieldKey).sort()).toEqual(["newContact.email", "newContact.fullName", "newContact.idNumber"]);
  });
});

describe("only an automation step can do these", () => {
  it("refuses a person's request to link or auto-apply, whatever its permissions", async () => {
    const fx = await setup("apply-person-refused");
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [] });
    const link = linkProposalForAutomation(fx.staff.ctx, {
      proposalId: proposal.id,
      subjectId: response.id,
      effectKey: "x",
      automationName: "ZZ UX TEST",
      contactId: null,
      companyId: null,
      claim: { stepRunId: "x", claimToken: "x" },
    });
    await expect(link).rejects.toBeInstanceOf(PermissionError);
    await expect(
      autoApplyProposal(fx.staff.ctx, { proposalId: proposal.id, mode: "fill_blank", effectKey: "x", claim: { stepRunId: "x", claimToken: "x" } }),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});
