// Staff writes return the changed row. An agent write returns the Proposal it created instead, which has resource and changes.
export function isProposalResult(value: unknown): boolean {
  return typeof value === "object" && value !== null && "resource" in value && "changes" in value;
}
