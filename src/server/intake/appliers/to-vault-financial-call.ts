import { AppError } from "@/lib/errors";
import { readChangeValue } from "./read-change-value";

export type VaultFinancialCall =
  | { op: "financialUpdate"; input: Record<string, unknown> }
  | { op: "financialApprove"; input: { documentId: string; acknowledgeFlags: boolean; expectedUpdatedAt: string } };

const INVALID_MESSAGE = "This financial proposal has no usable details. Reject it and ask again.";

// An agent's financial proposal keeps its call in changes: { op: "financialUpdate", documentId, patch } or
// { op: "financialApprove", documentId, expectedUpdatedAt, snapshot }. An approval applies only to the reading the agent
// saw (expectedUpdatedAt), and the agent's acknowledgement of findings never carries over: the approver acknowledges
// again in the review form. Returns the call to make as the approving person.
export function toVaultFinancialCall(changes: unknown): VaultFinancialCall {
  const op = readChangeValue(changes, "op");
  const documentId = readChangeValue(changes, "documentId");
  if (typeof documentId !== "string" || documentId.length === 0) throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
  if (op === "financialApprove") {
    const expectedUpdatedAt = readChangeValue(changes, "expectedUpdatedAt");
    if (typeof expectedUpdatedAt !== "string" || expectedUpdatedAt.length === 0) throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
    return { op, input: { documentId, acknowledgeFlags: false, expectedUpdatedAt } };
  }
  if (op === "financialUpdate") {
    const patch = readChangeValue(changes, "patch");
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
    // The document is the one named on the proposal, whatever the patch says.
    return { op, input: { ...(patch as Record<string, unknown>), documentId } };
  }
  throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
}
