import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { createContact } from "@/server/contacts/create-contact";
import { findContactIdsByEmail } from "../find-contact-ids-by-email";
import { assertApproverMay } from "./assert-approver-may";
import { buildNewContactInput } from "./build-new-contact-input";
import type { FieldForApply, ProposalForApply } from "./intake-applier";

// Creates the contact as the approving person (needs contacts:create) and links the item to it. An item already linked to a
// contact makes no second one. The email is checked again here, because a contact with it may have been made since.
export async function applyNewContact(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "contacts", "create", "the contacts create permission");
  if (proposal.contactId) throw new ConflictError("This item is already linked to a contact. Reject the new contact changes, then apply.");
  const input = buildNewContactInput(fields);
  const details = input.details as { value: string }[];
  const email = details[0]?.value;
  if (email && (await findContactIdsByEmail(ctx, email)).length > 0) {
    throw new ConflictError("A contact with this email already exists. Reject the new contact changes and link that contact instead.");
  }
  const created = await createContact(ctx, input);
  await getScopedDb(ctx).proposal.updateMany({ where: { id: proposal.id, contactId: null }, data: { contactId: created.id } });
}
