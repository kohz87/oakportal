import { isProposed } from "@/lib/proposals/is-proposed";
import type { ProposedResult } from "@/lib/proposals/write-result";

// Narrows a write result to the applied value. Throws when a service sent the change for approval instead.
export function applied<T>(result: T): Exclude<T, ProposedResult> {
  if (isProposed(result)) throw new Error("Expected the change to be applied, got a proposal " + result.proposalId);
  return result as Exclude<T, ProposedResult>;
}
