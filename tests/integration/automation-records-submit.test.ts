import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { createContactFormLink } from "@/server/forms/create-contact-form-link";
import { getSubmission } from "@/server/forms/get-submission";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRecordContact } from "./helpers/make-record-contact";

// "Update records from the response" from a real submit: the answers, the item and the stored ID number hash are the ones
// submitFormAnswers writes, and the runner does the rest. All names and numbers are made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const MAPPED = "S1234567D";
const OTHER = "S0000001I";
const GRANTS = [
  ...AUTOMATION_GRANTS,
  ["intake", "READ"],
  ["intake", "APPROVE"],
  ["contacts", "READ"],
  ["contacts", "UPDATE"],
  ["contacts", "CREATE"],
  ["companies", "READ"],
  ["companies", "UPDATE"],
  ["forms", "CREATE"],
] as Parameters<typeof makeBuilderFixture>[1];

// A published form with a name, an email, the respondent's own NRIC (mapped), a second person's NRIC (not mapped) and a nationality,
// and an enabled automation with the record step.
async function setup(label: string, config: Record<string, unknown>) {
  const fx = await makeBuilderFixture(label, GRANTS);
  workspaces.push(fx.workspaceId);
  const where = { workspaceId: fx.workspaceId, formId: fx.formId };
  await db.formField.updateMany({ where: { ...where, key: "name" }, data: { options: { mapTo: "contact.fullName" } } });
  const add = (key: string, label: string, position: number, mapTo?: string) =>
    db.formField.create({ data: { ...where, type: "SHORT_TEXT", key, label, position, ...(mapTo ? { options: { mapTo } } : {}) } });
  await add("respondent_nric", "NRIC", 4, "contact.idNumber");
  await add("d_nric", "Director 2 NRIC", 5);
  await add("nationality", "Nationality", 6, "contact.nationality");
  const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  await db.automationStep.create({
    data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "UPDATE_RECORDS_FROM_RESPONSE", config: config as object },
  });
  return fx;
}

async function submitAndRun(fx: { workspaceId: string; formId: string }, answers: Record<string, unknown>, contactLinkId?: string) {
  const respondent: Ctx = { userId: null, workspaceId: fx.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: fx.formId };
  const result = await submitFormAnswers(respondent, { formId: fx.formId, answers, ...(contactLinkId ? { contactLinkId } : {}) });
  await runWorkspaceAutomations(makeSystemCtx(fx.workspaceId, "ZZ UX TEST runner", []), new Date(Date.now() + 1000));
  expect(await db.automationStepRun.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } })).toMatchObject({ status: "SUCCEEDED" });
  return result;
}

const answers = (extra: Record<string, unknown> = {}) => ({
  name: "ZZ UX TEST Submitter",
  email: "zz.submitter.unknown@example.invalid",
  respondent_nric: MAPPED,
  d_nric: OTHER,
  nationality: "Singaporean",
  ...extra,
});

describe("a response submitted through the form", () => {
  it("stores the hash beside the answers, matches by ID number and fills the blank field", async () => {
    const fx = await setup("au-submit-id", { contactMatch: "email_or_id", autoApply: "fill_blank" });
    const own = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Submitter", idNumber: MAPPED, nationality: null });
    const director = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Director Two", idNumber: OTHER, nationality: null });

    const result = await submitAndRun(fx, answers());

    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: result.submissionId } });
    expect(stored.metadata).toEqual({ idNumberMatch: { fieldKey: "respondent_nric", hash: hashIdNumber(MAPPED) } });
    expect(JSON.stringify(stored.answers)).not.toContain(hashIdNumber(MAPPED));
    expect(JSON.stringify(stored)).not.toContain(MAPPED);
    expect(JSON.stringify(await getSubmission(fx.staff.ctx, { formId: fx.formId, submissionId: result.submissionId }))).not.toContain(hashIdNumber(MAPPED));

    const item = await getIntakeItem(fx.staff.ctx, { proposalId: result.proposalId! });
    expect(item).toMatchObject({ kind: "FORM", contactName: "ZZ UX TEST Submitter" });
    expect(item!.fields.find((field) => field.fieldKey === "contact.nationality")).toMatchObject({ decision: "ACCEPTED", filledByAutomation: true });
    expect((await db.contact.findFirstOrThrow({ where: { id: own.id } })).nationality).toBe("Singaporean");
    expect((await db.contact.findFirstOrThrow({ where: { id: director.id } })).nationality).toBeNull();
  });

  it("never matches by another person's ID number on the same response", async () => {
    const fx = await setup("au-submit-other", { contactMatch: "email_or_id", autoApply: "fill_blank" });
    const director = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Director Two", idNumber: OTHER, nationality: null });

    const result = await submitAndRun(fx, answers());

    expect((await db.proposal.findFirstOrThrow({ where: { id: result.proposalId! } })).contactId).toBeNull();
    expect((await db.contact.findFirstOrThrow({ where: { id: director.id } })).nationality).toBeNull();
  });

  it("proposes a new contact with the mapped ID number", async () => {
    const fx = await setup("au-submit-new", { contactMatch: "email_or_id", proposeNewContact: true });

    const result = await submitAndRun(fx, answers());

    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: result.submissionId } });
    const proposed = await db.proposalField.findFirstOrThrow({ where: { proposalId: result.proposalId!, fieldKey: "newContact.idNumber" } });
    expect(proposed.incomingValue).toEqual((stored.answers as Record<string, unknown>).respondent_nric);
  });

  it("leaves a contact's own link to a person: no new contact, nothing filled in", async () => {
    const fx = await setup("au-submit-link", { proposeNewContact: true, autoApply: "fill_blank" });
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Linked", nationality: null });
    const staff = await addMember(fx.workspaceId, [["forms", "CREATE"]]);
    const link = await createContactFormLink(staff.ctx, { formId: fx.formId, contactId: contact.id });

    const result = await submitAndRun(fx, answers(), link.linkId);

    expect((await db.proposal.findFirstOrThrow({ where: { id: result.proposalId! } })).contactId).toBe(contact.id);
    expect(await db.proposalField.count({ where: { proposalId: result.proposalId!, fieldKey: { startsWith: "newContact." } } })).toBe(0);
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBeNull();
  });
});
