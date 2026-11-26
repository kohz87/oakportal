import { ValidationError } from "@/lib/errors";
import { assertItemLinked } from "./assert-item-linked";

interface ApplyCandidate {
  companyId: string | null;
  contactId: string | null;
  fields: readonly { fieldKey: string; decision: string }[];
}

// Why a claimed item cannot be applied as it stands: an error to show, "REJECT_ALL" when nothing was accepted, or null.
export function refuseApply(proposal: ApplyCandidate): ValidationError | "REJECT_ALL" | null {
  if (proposal.fields.length === 0) return new ValidationError("Use Approve or Reject for this item.");
  if (proposal.fields.some((field) => field.decision === "PENDING")) {
    return new ValidationError("Accept or reject every change before applying.");
  }
  const accepted = proposal.fields.filter((field) => field.decision === "ACCEPTED");
  if (accepted.length === 0) return "REJECT_ALL";
  try {
    assertItemLinked(accepted, proposal);
  } catch (err) {
    if (err instanceof ValidationError) return err;
    throw err;
  }
  return null;
}
