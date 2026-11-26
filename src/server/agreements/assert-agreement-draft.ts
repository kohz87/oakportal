import { ConflictError } from "@/lib/errors";

// Drafts can be edited, lettered and sent. An effective or cancelled agreement is read-only.
export function assertAgreementDraft(agreement: { status: string }): void {
  if (agreement.status !== "DRAFT") {
    throw new ConflictError("This agreement is " + (agreement.status === "CANCELLED" ? "cancelled" : "effective") + " and can no longer be changed.");
  }
}
