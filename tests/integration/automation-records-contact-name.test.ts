import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { contactNameOfResponse } from "@/server/automations/actions/records/contact-name-of-response";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { markStepNeedsAttention } from "@/server/automations/run/mark-step-needs-attention";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { addMember } from "./helpers/add-member";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// A new contact is never named after the company; a relink says what stays on the old record. Made-up data only.
const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

describe("the name a proposed contact may take", () => {
  it("is nothing when the respondent shows under the company's name", async () => {
    const fx = await setup("name-company");
    const { ctx } = (await stepFor(fx, "zz-none", {})).adapterInput;
    const input = { formId: fx.formId, respondentName: "ZZ UX TEST Co", answers: { company: "ZZ UX TEST Co" } };
    expect(await contactNameOfResponse(ctx, input)).toBe("");
    expect(await contactNameOfResponse(ctx, { ...input, respondentName: "ZZ UX TEST Person" })).toBe("ZZ UX TEST Person");
  });
});

describe("a response shown under the company's name", () => {
  it("makes no empty intake item: there is no contact name to propose", async () => {
    const fx = await setup("name-empty");
    const response = await fx.addResponse({ respondentName: "ZZ UX TEST Co", respondentEmail: "zz.empty@example.test", answers: { company: "ZZ UX TEST Co" } });

    const out = await runUpdateRecordsStep((await stepFor(fx, response.id, { proposeNewContact: true })).adapterInput);

    expect(out).toEqual({ outputKind: "none", outputRef: response.id });
    expect(await db.proposal.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });
});

describe("a relink after an automation filled a value in", () => {
  it("says on the item that the value stays on the old record", async () => {
    const fx = await setup("name-relink");
    const email = "zz.relink@example.test";
    await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Old", email, nationality: null });
    const other = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST New", nationality: "Malaysian" });
    const response = await fx.addResponse({ respondentEmail: email, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [
        { fieldKey: "contact.nationality", label: "Nationality", currentValue: null, incomingValue: "Singaporean" },
        { fieldKey: "contact.fullName", label: "Name", currentValue: "ZZ UX TEST Old", incomingValue: "ZZ UX TEST Renamed" },
      ],
    });
    await runUpdateRecordsStep((await stepFor(fx, response.id, { autoApply: "fill_blank" })).adapterInput);
    const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"]]);

    await linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: other.id });

    const item = await db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
    expect(item.note).toContain("already filled in 1 value");
  });
});

describe("a step the runner gives up on", () => {
  it("settles what it had claimed, without waiting for someone to open the item", async () => {
    const fx = await setup("name-settle");
    const response = await fx.addResponse({ answers: {} });
    const made = await stepFor(fx, response.id, {});
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Held", nationality: null });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "contact.nationality", label: "Nationality", currentValue: null, incomingValue: "Singaporean" }],
    });
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id } });
    await db.proposalField.update({ where: { id: field.id }, data: { decision: "ACCEPTED", decidedAt: new Date() } });
    const { claim } = made.adapterInput;
    await db.proposal.update({ where: { id: proposal.id }, data: { contactId: contact.id, changes: { autoClaim: { stepRunId: claim.stepRunId, fieldIds: [field.id] } } } });

    // The runner closes steps under its own ctx, which has no grants.
    await markStepNeedsAttention(makeSystemCtx(fx.workspaceId, "Automations", []), { id: made.stepId, runId: made.runId, claimToken: claim.claimToken }, "ZZ UX TEST gave up", "ZZ", new Date());

    expect((await db.proposalField.findFirstOrThrow({ where: { id: field.id } })).decision).toBe("PENDING");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes).not.toHaveProperty("autoClaim");
  });
});
