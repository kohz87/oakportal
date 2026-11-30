import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";
import { deferOccurrence } from "@/server/billing/mutate/defer-occurrence";
import { enterOccurrenceQuantity } from "@/server/billing/mutate/enter-occurrence-quantity";
import { reopenOccurrence } from "@/server/billing/mutate/reopen-occurrence";
import { waiveOccurrence } from "@/server/billing/mutate/waive-occurrence";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { assertApproverMay } from "./assert-approver-may";
import { assertOccurrenceUnchanged } from "./assert-occurrence-unchanged";
import { BILLING_DEFER_DATE_KEY, BILLING_DEFER_REASON_KEY, BILLING_QUANTITY_KEY, BILLING_REOPEN_KEY, BILLING_WAIVE_REASON_KEY } from "./billing-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Applies an accepted billing proposal as the approving person. The approver must hold billing:update as well as
// intake:approve (checked first, so the item stays pending for someone who has it). The row must still be as the agent saw
// it. Then the same service a person would call runs, and it writes its own audit entry.
export async function applyBillingChange(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "billing", "update", "the billing update permission");
  const op = readChangeValue(proposal.changes, "op");
  const occurrenceId = readChangeValue(proposal.changes, "occurrenceId");
  const fromStatus = readChangeValue(proposal.changes, "fromStatus");
  const fromExpectedDay = readChangeValue(proposal.changes, "fromExpectedDay");
  if (typeof op !== "string" || typeof occurrenceId !== "string" || typeof fromStatus !== "string" || typeof fromExpectedDay !== "string") {
    throw new AppError("This billing proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  await assertOccurrenceUnchanged(ctx, occurrenceId, fromStatus, fromExpectedDay);
  switch (op) {
    case "enterQuantity": {
      const quantity = readAcceptedValue(fields, BILLING_QUANTITY_KEY);
      if (typeof quantity !== "string") throw new ValidationError("Accept the quantity to apply it.");
      // A person may have entered a quantity since the proposal; the approver saw the old one, so the item is refused, not overwritten.
      const fromQuantity = readChangeValue(proposal.changes, "fromQuantity");
      if (fromQuantity !== null && typeof fromQuantity !== "string") throw new AppError("This billing proposal has no details to apply.", "CHANGES_INVALID", 422);
      if ((await describeOccurrenceForAgent(ctx, occurrenceId)).quantity !== fromQuantity) {
        throw new ConflictError("The quantity changed since the proposal. Propose it again.");
      }
      await enterOccurrenceQuantity(ctx, { id: occurrenceId, quantity });
      return;
    }
    case "deferOccurrence": {
      // The new date and the reason are one decision: applying a date without its reason would leave the audit trail thin.
      const date = readAcceptedValue(fields, BILLING_DEFER_DATE_KEY);
      const reason = readAcceptedValue(fields, BILLING_DEFER_REASON_KEY);
      if (typeof date !== "string" || typeof reason !== "string") throw new ValidationError("Accept the new date and its reason together.");
      await deferOccurrence(ctx, { id: occurrenceId, date, reason });
      return;
    }
    case "reopenOccurrence": {
      if (readAcceptedValue(fields, BILLING_REOPEN_KEY) === undefined) throw new ValidationError("Accept the reopen to apply it.");
      await reopenOccurrence(ctx, { id: occurrenceId });
      return;
    }
    case "waiveOccurrence": {
      const reason = readAcceptedValue(fields, BILLING_WAIVE_REASON_KEY);
      if (typeof reason !== "string") throw new ValidationError("Accept the waiver reason to apply it.");
      await waiveOccurrence(ctx, { id: occurrenceId, reason });
      return;
    }
    default:
      throw new AppError("This billing change is not known.", "CHANGES_INVALID", 422);
  }
}
