import { claimAutoApply } from "@/server/intake/claim-auto-apply";
import { db } from "@/lib/db/client";
import { makeFormProposal } from "./make-form-proposal";
import { makeRecordContact } from "./make-record-contact";
import type { recordsStepFixture } from "./records-step-fixture";

// A made-up item linked to a contact by the record step's own run, with a nationality an automation may claim and a company name only a person decides. The record
// step holds a live claim; claim() claims the nationality for it, as the automatic write does before it writes.
export async function nationalityItem(steps: ReturnType<typeof recordsStepFixture>, label: string) {
  const fx = await steps.setup(label);
  const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Claimed", nationality: null });
  const response = await fx.addResponse({ answers: {} });
  const proposal = await makeFormProposal(fx.workspaceId, response.id, {
    contactId: contact.id,
    rows: [
      { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" },
      { fieldKey: "company.name", label: "Company name", currentValue: null, incomingValue: "ZZ UX TEST New Name Pte Ltd" },
    ],
  });
  const made = await steps.stepFor(fx, response.id, { autoApply: "fill_blank" });
  const field = await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, fieldKey: "contact.nationality" } });
  await db.proposal.update({ where: { id: proposal.id }, data: { changes: { flags: [], linkedContactByAutomation: made.effectKey } } });
  // What a step passes to claim the nationality: its own claim and effect key, and the links it read.
  const claimInput = (step = made) => ({
    claim: step.adapterInput.claim,
    proposalId: proposal.id,
    fieldIds: [field.id],
    links: { companyId: null, contactId: contact.id },
    effectKey: step.effectKey,
    companyFollowsContact: false,
  });
  const claim = () => claimAutoApply(made.adapterInput.ctx, claimInput());
  return { fx, contact, proposal, made, field, claim, claimInput };
}
