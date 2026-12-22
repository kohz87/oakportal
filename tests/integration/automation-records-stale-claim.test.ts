import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { autoApplyProposal } from "@/server/intake/auto-apply-proposal";
import { claimAutoApply } from "@/server/intake/claim-auto-apply";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { rejectProposal } from "@/server/intake/reject-proposal";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { addMember } from "./helpers/add-member";
import { makeRecordCompany } from "./helpers/make-record-company";
import { nationalityItem } from "./helpers/nationality-item";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// What a person meets on an item whose automatic write stopped part-way (C review 2, findings 3 and 5; C review 4, finding 2). All data is made up.
const steps = recordsStepFixture();
afterAll(steps.clearWorkspaces);

// The step claimed the nationality, wrote it (or not), and its lease ran out before it could say so.
async function stopped(label: string, wrote: boolean) {
  const item = await nationalityItem(steps, label);
  await item.claim();
  if (wrote) await db.contact.update({ where: { id: item.contact.id }, data: { nationality: "Singaporean" } });
  await db.automationStepRun.update({ where: { id: item.made.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
  const person = await addMember(item.fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"], ["contacts", "READ"], ["contacts", "UPDATE"]]);
  const row = () => db.proposalField.findFirstOrThrow({ where: { id: item.field.id } });
  const view = async () => (await getIntakeItem(person.ctx, { proposalId: item.proposal.id }))!.fields.find((field) => field.id === item.field.id)!;
  return { ...item, person, row, view };
}

describe("a claimed field the record already holds", () => {
  it("cannot be rejected, and shows as filled in", async () => {
    const { person, field, row, view } = await stopped("stale-written", true);

    await expect(decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" })).rejects.toThrow("already filled this in");

    expect((await row()).decision).toBe("ACCEPTED");
    expect((await view()).filledByAutomation).toBe(true);
  });

  it("is left accepted by Reject all", async () => {
    const { person, proposal, row } = await stopped("stale-reject-all", true);

    await rejectProposal(person.ctx, { proposalId: proposal.id });

    expect((await row()).decision).toBe("ACCEPTED");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).note).toContain("stays on the record");
  });
});

describe("a claimed field the record does not hold", () => {
  it("is undecided again when the item is opened", async () => {
    const { view } = await stopped("stale-blank-open", false);

    expect(await view()).toMatchObject({ decision: "PENDING", filledByAutomation: false });
  });

  it("takes a person's rejection", async () => {
    const { person, field, row } = await stopped("stale-blank-reject", false);

    await decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" });

    expect((await row()).decision).toBe("REJECTED");
  });

  it("is applied with the rest by Apply accepted changes", async () => {
    const { person, proposal, contact } = await stopped("stale-blank-apply", false);
    await db.proposalField.deleteMany({ where: { proposalId: proposal.id, fieldKey: "company.name" } });
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id } });

    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: fields.map((each) => each.id) });

    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Singaporean");
  });
});

describe("an item with every field filled in by a stopped step", () => {
  it("is closed as applied when it is opened", async () => {
    const { proposal, view } = await stopped("stale-all", true);
    await db.proposalField.deleteMany({ where: { proposalId: proposal.id, fieldKey: "company.name" } });

    await view();

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
  });
});

describe("a claim another step still holds", () => {
  it("is left alone", async () => {
    const { claim, claimInput, fx, made, proposal } = await nationalityItem(steps, "stale-other-step");
    await claim();
    const other = await steps.stepFor(fx, proposal.sourceRef!, { autoApply: "fill_blank" });

    const held = await claimAutoApply(other.adapterInput.ctx, claimInput(other));

    expect(held).toBeNull();
    const changes = (await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes as { autoClaim: { stepRunId: string } };
    expect(changes.autoClaim.stepRunId).toBe(made.stepId);
  });
});

describe("a stopped step's claim met by another step", () => {
  it("is settled, not taken over: what it wrote stays filled in", async () => {
    const { claim, contact, field, fx, proposal, made } = await nationalityItem(steps, "stale-takeover");
    await claim();
    await db.contact.update({ where: { id: contact.id }, data: { nationality: "Singaporean" } });
    await db.automationStepRun.update({ where: { id: made.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
    // A second step that linked the company of the same item, with its own field to fill.
    const other = await steps.stepFor(fx, proposal.sourceRef!, { autoApply: "fill_blank" });
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Owned Co Pte Ltd");
    const code = await db.proposalField.update({
      where: { id: (await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, fieldKey: "company.name" } })).id },
      data: { fieldKey: "company.primarySsicCode", label: "Main industry code", incomingValue: "62010" },
    });
    const changes = (await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes as Record<string, unknown>;
    await db.proposal.update({ where: { id: proposal.id }, data: { companyId: company.id, changes: { ...changes, linkedCompanyByAutomation: other.effectKey } as never } });

    await autoApplyProposal(other.adapterInput.ctx, { proposalId: proposal.id, mode: "fill_blank", effectKey: other.effectKey, claim: other.adapterInput.claim });

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("62010");
    expect((await db.proposalField.findFirstOrThrow({ where: { id: field.id } })).decision).toBe("ACCEPTED");
    const after = (await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes as { autoAppliedFieldIds: string[] };
    expect(after.autoAppliedFieldIds).toEqual(expect.arrayContaining([field.id, code.id]));
    const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"], ["contacts", "READ"], ["companies", "READ"]]);
    const view = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(view?.fields.find((each) => each.id === field.id)).toMatchObject({ filledByAutomation: true });
    await expect(decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" })).rejects.toThrow("already filled this in");
  });

  // Reached only when the claim stops after the caller settled the item, so it is driven without that settle.
  it("is not adopted when it stopped after the settle: the claim is refused and stays the other step's", async () => {
    const { claim, claimInput, fx, made, proposal } = await nationalityItem(steps, "stale-never-adopt");
    await claim();
    await db.automationStepRun.update({ where: { id: made.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
    const other = await steps.stepFor(fx, proposal.sourceRef!, { autoApply: "fill_blank" });

    await expect(claimAutoApply(other.adapterInput.ctx, claimInput(other))).rejects.toThrow("changed while it was being filled in");

    const changes = (await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes as { autoClaim: { stepRunId: string } };
    expect(changes.autoClaim.stepRunId).toBe(made.stepId);
  });
});
