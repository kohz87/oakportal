import { AppError } from "@/lib/errors";
import { readChangeValue } from "./read-change-value";

export type VaultFinancialCall =
  | { op: "financialUpdate"; input: Record<string, unknown> }
  | { op: "financialApprove"; input: { documentId: string; acknowledgeFlags: boolean } };

const INVALID_MESSAGE = "This financial proposal has no usable details. Reject it and ask again.";

// An agent's financial proposal keeps its call in changes: { op: "financialUpdate", documentId, patch } or
// { op: "financialApprove", documentId, acknowledgeFlags }. Returns the call to make as the approving person.
export function toVaultFinancialCall(changes: unknown): VaultFinancialCall {
  const op = readChangeValue(changes, "op");
  const documentId = readChangeValue(changes, "documentId");
  if (typeof documentId !== "string" || documentId.length === 0) throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
  if (op === "financialApprove") {
    return { op, input: { documentId, acknowledgeFlags: readChangeValue(changes, "acknowledgeFlags") === true } };
  }
  if (op === "financialUpdate") {
    const patch = readChangeValue(changes, "patch");
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
    // The document is the one named on the proposal, whatever the patch says.
    return { op, input: { ...(patch as Record<string, unknown>), documentId } };
  }
  throw new AppError(INVALID_MESSAGE, "CHANGES_INVALID", 422);
}
