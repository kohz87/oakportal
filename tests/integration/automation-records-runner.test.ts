import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeBuilderFixture, AUTOMATION_GRANTS } from "./helpers/make-builder-fixture";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";

// "Update records from the response" driven by the runner, as the job does it: the claim, the owner check and the step's grants
// included. All data is made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const EMAIL = "zz.runner@example.invalid";
const OWNER_GRANTS = [
  ...AUTOMATION_GRANTS,
  ["intake", "READ"],
  ["intake", "APPROVE"],
  ["contacts", "READ"],
  ["contacts", "UPDATE"],
  ["contacts", "CREATE"],
  ["companies", "READ"],
  ["companies", "UPDATE"],
] as Parameters<typeof makeBuilderFixture>[1];

async function setup(label: string, config: Record<string, unknown>, grants = OWNER_GRANTS) {
  const fx = await makeBuilderFixture(label, grants);
  workspaces.push(fx.workspaceId);
  const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
  await db.automationStep.create({
    data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "UPDATE_RECORDS_FROM_RESPONSE", config: config as object },
  });
  return { fx, automation };
}

async function submitted(workspaceId: string, formId: string, submissionId: string) {
  await db.automationEvent.create({
    data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + submissionId, subjectId: submissionId, formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
  });
  await runWorkspaceAutomations(makeSystemCtx(workspaceId, "ZZ UX TEST runner", []), new Date(Date.now() + 1000));
}

const nationalityRow = { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" };

describe("the records step through the runner", () => {
  it("links the matched contact, fills the blank field, and intake names the automation", async () => {
    const { fx, automation } = await setup("au-runner-apply", { autoApply: "fill_blank" });
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Runner", email: EMAIL, nationality: null });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [nationalityRow] });

    await submitted(fx.workspaceId, fx.formId, response.id);

    expect(await db.automationStepRun.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } })).toMatchObject({ status: "SUCCEEDED", outputKind: "proposal", outputRef: proposal.id });
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Singaporean");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
    const item = await getIntakeItem(fx.staff.ctx, { proposalId: proposal.id });
    expect(item).toMatchObject({ kind: "FORM", linkedByAutomation: automation.name, contactName: "ZZ UX TEST Runner" });
  });

  it("lists a linked item with the automation's name while it is still to be checked", async () => {
    const { fx, automation } = await setup("au-runner-list", { autoApply: "off" });
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Listed", email: EMAIL });
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
    await makeFormProposal(fx.workspaceId, response.id, { rows: [nationalityRow] });

    await submitted(fx.workspaceId, fx.formId, response.id);

    const { items } = await listIntakeItems(fx.staff.ctx);
    expect(items.map((item) => [item.kind, item.linkedByAutomation])).toEqual([["FORM", automation.name]]);
  });

  it("pauses the automation when its owner cannot change contacts and auto-apply is on", async () => {
    const noChange = OWNER_GRANTS!.filter(([resource, action]) => !(resource === "contacts" && action === "UPDATE"));
    const { fx, automation } = await setup("au-runner-owner", { autoApply: "fill_blank" }, noChange);
    const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });

    await submitted(fx.workspaceId, fx.formId, response.id);

    expect((await db.automation.findFirstOrThrow({ where: { id: automation.id } })).status).toBe("PAUSED");
    expect((await db.automationStepRun.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } })).status).toBe("NEEDS_ATTENTION");
  });
});

describe("a proposed new contact with mapped contact fields", () => {
  it("is made by a person in one go, with the mapped fields on it, and the item is linked to it", async () => {
    const { fx } = await setup("au-runner-new", { proposeNewContact: true, autoApply: "fill_blank" });
    const email = "zz.newcomer@example.invalid";
    const response = await fx.addResponse({ respondentName: "ZZ UX TEST Newcomer", respondentEmail: email, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows: [nationalityRow] });

    await submitted(fx.workspaceId, fx.formId, response.id);
    // The automation never makes the contact, whatever its settings.
    expect(await db.contact.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
    expect(await getIntakeItem(fx.staff.ctx, { proposalId: proposal.id })).toMatchObject({ needsContact: false });

    const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["contacts", "READ"], ["contacts", "CREATE"]]);
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id }, select: { id: true } });
    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: fields.map((field) => field.id) });

    const contact = await db.contact.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } });
    expect(contact).toMatchObject({ fullName: "ZZ UX TEST Newcomer", nationality: "Singaporean" });
    expect(await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).toMatchObject({ status: "APPLIED", contactId: contact.id });
  });
});
