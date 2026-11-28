import type { ProposedResult } from "./write-result";

// True when the write was sent for approval instead of being applied. Works on a WriteResult and on the
// "applied value or ProposedResult" a propose-aware service returns.
export function isProposed(result: unknown): result is ProposedResult {
  return typeof result === "object" && result !== null && (result as { kind?: unknown }).kind === "proposed" && typeof (result as { proposalId?: unknown }).proposalId === "string";
}
