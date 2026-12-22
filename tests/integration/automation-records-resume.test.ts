import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { createAutomationProposal } from "@/server/automations/actions/records/create-automation-proposal";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { contactApplier } from "@/server/intake/appliers/contact-applier";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { addMember } from "./helpers/add-member";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// A step that stopped between its write and the marking of it, and an item that must never exist without its rows. All data is made up.
const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

const EMAIL = "zz.resume@example.invalid";

// The step writes the field and then loses its claim, so neither the mark nor the hand-back can be written (as when the worker dies).
async function stoppedAfterWrite(label: string) {
  const fx = await setup(label);
  const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Resume", email: EMAIL, nationality: null });
  const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
  const proposal = await makeFormProposal(fx.workspaceId, response.id, {
    rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
  });
  const made = await stepFor(fx, response.id, { autoApply: "fill_blank" });
  const where = { id: made.stepId };
  const real = contactApplier.apply.bind(contactApplier);
  const spy = vi.spyOn(contactApplier, "apply").mockImplementationOnce(async (...args) => {
    await real(...args);
    await db.automationStepRun.update({ where, data: { claimToken: "zz-taken-over" } });
  });
  await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("no longer held");
  spy.mockRestore();
  const row = () => db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id } });
  return { fx, contact, proposal, made, where, row };
}

describe("a step that stopped after its write", () => {
  it("counts the field as filled in on the next try, and settles the item", async () => {
    const { contact, proposal, made, where } = await stoppedAfterWrite("resume-count");
    await db.automationStepRun.update({ where, data: { claimToken: made.adapterInput.claim.claimToken } });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Singaporean");
  });

  it("cannot be rejected once the step's lease has run out, since the record holds it", async () => {
    const { fx, proposal, where, row } = await stoppedAfterWrite("resume-person");
    const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"]]);
    const field = await row();
    await expect(decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" })).rejects.toThrow("filling in this item");
    await db.automationStepRun.update({ where, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });

    await expect(decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" })).rejects.toThrow("already filled this in");

    const item = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(item?.fields[0]?.filledByAutomation).toBe(true);
    // The settle is recorded under the stopped step's automation, not under the person who happened to act.
    const settled = await db.auditLog.findFirstOrThrow({ where: { proposalId: proposal.id, action: "INTAKE_APPLIED" } });
    expect(settled.actorName).toMatch(/^Automation ".*" \(stopped part-way\)$/);
    expect([settled.actorType, settled.actorId]).toEqual(["SYSTEM", null]);
  });
});

describe("an item an automation makes (finding 9)", () => {
  it("does not exist when its rows cannot be written", async () => {
    const fx = await setup("resume-atomic");
    const response = await fx.addResponse({ answers: {} });
    const made = await stepFor(fx, response.id, {});

    const failure = createAutomationProposal(made.adapterInput.ctx, {
      automationName: made.automationName,
      effectKey: made.adapterInput.effectKey,
      claim: made.adapterInput.claim,
      subjectId: response.id,
      resource: "forms",
      title: "Response from ZZ UX TEST Atomic",
      companyId: null,
      contactId: null,
      rows: [{ fieldKey: "newContact.fullName", label: null as never, currentValue: null, incomingValue: "ZZ UX TEST Atomic" }],
    });

    await expect(failure).rejects.toThrow();
    expect(await db.proposal.count({ where: { workspaceId: fx.workspaceId, sourceRef: response.id } })).toBe(0);
  });
});
