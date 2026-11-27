import type { Ctx } from "@/lib/ctx/types";
import { AppError, ValidationError } from "@/lib/errors";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { MERGE_CONTACTS_KEY } from "./agent-write-field-keys";
import { assertContactsUnchanged } from "./assert-contacts-unchanged";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Merges the sources into the master as the approving person. The merge key is the proposal id, so a repeat is a no-op.
// The version hash (contact rows, emails, phones, company links) is compared inside the merge's transaction, and no ID
// number is ever moved by an agent's merge.
export async function applyContactMerge(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const accepted = readAcceptedValue(fields, MERGE_CONTACTS_KEY);
  const snapshot = readChangeValue(proposal.changes, "snapshot");
  if (!accepted || typeof accepted !== "object" || snapshot === undefined) {
    throw new ValidationError("Accept the merge to apply it.");
  }
  const { masterContactId, sourceContactIds } = accepted as { masterContactId: string; sourceContactIds: string[] };
  const reasons = readChangeValue(proposal.changes, "matchingReasons");
  if (typeof masterContactId !== "string" || !Array.isArray(sourceContactIds)) {
    throw new AppError("This merge proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  const expectedVersion = assertContactsUnchanged(snapshot, masterContactId, sourceContactIds);
  await mergeContacts(
    ctx,
    {
      masterContactId,
      sourceContactIds,
      idempotencyKey: "proposal-" + proposal.id,
      matchingReasons: Array.isArray(reasons) ? reasons.filter((r): r is string => typeof r === "string") : [],
    },
    { expectedVersion, moveIdNumber: false },
  );
}
