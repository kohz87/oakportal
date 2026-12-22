import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { contactApplier } from "@/server/intake/appliers/contact-applier";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { rejectProposal } from "@/server/intake/reject-proposal";
import { addMember } from "./helpers/add-member";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// What a person can do with an item after (and while) an automation filled part of it in. All data is made up.
const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

const EMAIL = "zz.after@example.invalid";

// An item with a blank nationality (filled in by the automation) and an address change left for a person.
async function partlyFilled(label: string) {
  const fx = await setup(label);
  const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST After " + label, email: EMAIL, nationality: null, fullAddress: "ZZ 1 Test Road" });
  const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
  const proposal = await makeFormProposal(fx.workspaceId, response.id, {
    rows: [
      { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" },
      { fieldKey: "contact.fullAddress", label: "Contact address", currentValue: "ZZ 1 Test Road", incomingValue: "ZZ 2 Test Road" },
    ],
  });
  const made = await stepFor(fx, response.id, { autoApply: "fill_blank" });
  const person = await addMember(fx.workspaceId, [
    ["intake", "READ"],
    ["intake", "APPROVE"],
    ["contacts", "READ"],
    ["contacts", "UPDATE"],
  ]);
  const row = (fieldKey: string) => db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, fieldKey } });
  return { fx, contact, proposal, made, person, row };
}

describe("a person applying the rest of the item (C review 1, finding 1)", () => {
  it.each([true, false])("never writes the automation's value again over a newer one (item opened first: %s)", async (opened) => {
    const { contact, proposal, made, person, row } = await partlyFilled("again-" + opened);
    await runUpdateRecordsStep(made.adapterInput);
    await db.contact.update({ where: { id: contact.id }, data: { nationality: "Malaysian" } });

    if (opened) await getIntakeItem(person.ctx, { proposalId: proposal.id });
    const address = await row("contact.fullAddress");
    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: [address.id] });

    expect(await db.contact.findFirstOrThrow({ where: { id: contact.id } })).toMatchObject({ nationality: "Malaysian", fullAddress: "ZZ 2 Test Road" });
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
  });

  it("shows the field as filled in, and refuses a decision on it", async () => {
    const { proposal, made, person, row } = await partlyFilled("shown");
    await runUpdateRecordsStep(made.adapterInput);

    const item = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(item!.fields.map((field) => [field.fieldKey, field.filledByAutomation])).toEqual(
      expect.arrayContaining([
        ["contact.nationality", true],
        ["contact.fullAddress", false],
      ]),
    );
    const nationality = await row("contact.nationality");
    await expect(decideProposalField(person.ctx, { fieldId: nationality.id, decision: "REJECTED" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("settles as applied when the person rejects everything else and applies", async () => {
    const { proposal, made, person, row } = await partlyFilled("rest-rejected");
    await runUpdateRecordsStep(made.adapterInput);
    const address = await row("contact.fullAddress");
    await decideProposalField(person.ctx, { fieldId: address.id, decision: "REJECTED" });

    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: [address.id] });

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
  });

  it("keeps the filled field as accepted when the person rejects the whole item", async () => {
    const { proposal, made, person, row } = await partlyFilled("reject-all");
    await runUpdateRecordsStep(made.adapterInput);

    await rejectProposal(person.ctx, { proposalId: proposal.id });

    expect((await row("contact.nationality")).decision).toBe("ACCEPTED");
    expect((await row("contact.fullAddress")).decision).toBe("REJECTED");
  });
});

describe("a person deciding while the automation writes (finding 4)", () => {
  it("cannot reject a field the automation has claimed", async () => {
    const { contact, made, person, row } = await partlyFilled("race-field");
    const nationality = await row("contact.nationality");
    const real = contactApplier.apply.bind(contactApplier);
    let refused: unknown = null;
    const spy = vi.spyOn(contactApplier, "apply").mockImplementationOnce(async (...args) => {
      await decideProposalField(person.ctx, { fieldId: nationality.id, decision: "REJECTED" }).catch((err) => (refused = err));
      await real(...args);
    });

    await runUpdateRecordsStep(made.adapterInput);
    spy.mockRestore();

    const value = (await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality;
    // The record never holds a value the item says a person rejected.
    expect([value, (await row("contact.nationality")).decision]).toEqual(["Singaporean", "ACCEPTED"]);
    expect(refused).toBeInstanceOf(ConflictError);
  });

  it("cannot reject or apply the whole item while the automation is filling it in", async () => {
    const { proposal, made, person, row } = await partlyFilled("race-item");
    const real = contactApplier.apply.bind(contactApplier);
    const refused: unknown[] = [];
    const spy = vi.spyOn(contactApplier, "apply").mockImplementationOnce(async (...args) => {
      const address = await row("contact.fullAddress");
      await rejectProposal(person.ctx, { proposalId: proposal.id }).catch((err) => refused.push(err));
      await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: [address.id] }).catch((err) => refused.push(err));
      await real(...args);
    });

    await runUpdateRecordsStep(made.adapterInput);
    spy.mockRestore();

    expect(refused.map((err) => err instanceof ConflictError)).toEqual([true, true]);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
  });

  it("puts a claimed field back to undecided when the write fails, and writes it on the next try", async () => {
    const { contact, made, row } = await partlyFilled("write-fails");
    const spy = vi.spyOn(contactApplier, "apply").mockRejectedValueOnce(new Error("ZZ made-up failure"));

    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("ZZ made-up failure");
    spy.mockRestore();
    expect((await row("contact.nationality")).decision).toBe("PENDING");
    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Singaporean");
    expect((await row("contact.nationality")).decision).toBe("ACCEPTED");
  });
});
