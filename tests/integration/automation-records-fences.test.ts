import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { matchResponseContact } from "@/server/automations/actions/records/match-response-contact";
import { writeProposalFields } from "@/server/automations/actions/records/write-proposal-fields";
import { claimAutoApply } from "@/server/intake/claim-auto-apply";
import { settleAutoApply } from "@/server/intake/settle-auto-apply";
import { makeRecordContact } from "./helpers/make-record-contact";
import { nationalityItem } from "./helpers/nationality-item";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// What a step that lost its claim may not write, and which contacts a match leaves out. All names are made up.
const steps = recordsStepFixture();
afterAll(steps.clearWorkspaces);

describe("a step whose claim was taken over", () => {
  it("cannot claim fields or add rows", async () => {
    const { made, proposal, field, claimInput } = await nationalityItem(steps, "fence-token");
    const lost = { ...made.adapterInput.claim, claimToken: "zz-old-token" };

    await expect(claimAutoApply(made.adapterInput.ctx, { ...claimInput(), claim: lost })).rejects.toThrow("no longer held");
    await expect(
      writeProposalFields(made.adapterInput.ctx, {
        proposalId: proposal.id,
        effectKey: made.effectKey,
        claim: lost,
        rows: [{ fieldKey: "newContact.fullName", label: "Name", currentValue: null, incomingValue: "ZZ UX TEST Late" }],
      }),
    ).rejects.toThrow("no longer held");

    expect((await db.proposalField.findFirstOrThrow({ where: { id: field.id } })).decision).toBe("PENDING");
    expect(await db.proposalField.count({ where: { proposalId: proposal.id } })).toBe(2);
  });
});

describe("a step whose lease has run out, with its token unchanged", () => {
  it("cannot claim fields", async () => {
    const { made, field, claim } = await nationalityItem(steps, "fence-lease");
    await db.automationStepRun.update({ where: { id: made.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });

    await expect(claim()).rejects.toThrow("no longer held");

    expect((await db.proposalField.findFirstOrThrow({ where: { id: field.id } })).decision).toBe("PENDING");
  });
});

// Built by hand, with the lease kept live, so that only the settle's own check of the item can refuse.
describe("settling an item that moved under the step", () => {
  it.each(["claim", "link"])("writes nothing when the %s is no longer the one the step had", async (moved) => {
    const { fx, contact, proposal, made, field, claim } = await nationalityItem(steps, "fence-settle-" + moved);
    await claim();
    const elsewhere = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Right Person" });
    await db.proposalField.deleteMany({ where: { proposalId: proposal.id, fieldKey: "company.name" } });
    await db.proposal.update({
      where: { id: proposal.id },
      data: moved === "claim" ? { changes: { flags: [], linkedContactByAutomation: made.effectKey } } : { contactId: elsewhere.id },
    });

    const result = await settleAutoApply(made.adapterInput.ctx, {
      claim: made.adapterInput.claim,
      proposalId: proposal.id,
      links: { companyId: null, contactId: contact.id },
      written: [{ id: field.id, fieldKey: field.fieldKey }],
      released: [],
    });

    expect(result).toBe("lost");
    const item = await db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
    expect(item.status).toBe("PENDING");
    expect((item.changes as { autoAppliedFieldIds?: string[] }).autoAppliedFieldIds ?? []).toEqual([]);
  });
});

describe("matching by email", () => {
  it("leaves out a deleted contact, a deleted email and another workspace's contact", async () => {
    const fx = await steps.setup("fence-match");
    const other = await steps.setup("fence-match-other");
    const email = "zz.fence@example.invalid";
    const gone = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Gone", email });
    await db.contact.update({ where: { id: gone.id }, data: { deletedAt: new Date() } });
    const dropped = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Old Email", email });
    await db.contactDetail.updateMany({ where: { contactId: dropped.id }, data: { deletedAt: new Date() } });
    await makeRecordContact(other.workspaceId, { name: "ZZ UX TEST Elsewhere", email });
    const live = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Live", email });
    const made = await steps.stepFor(fx, (await fx.addResponse({ answers: {} })).id, {});

    const match = await matchResponseContact(made.adapterInput.ctx, { respondentEmail: email, idNumberHash: null, contactMatch: "email" });

    expect(match.contactIds).toEqual([live.id]);
  });
});
