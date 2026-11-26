export type OutsideAction = "Add fee" | "Review";

// Work for a company that no active fee covers. With an active service but no fee line the fix is "Add fee";
// with no active service at all someone has to look at the engagement, so the action is "Review".
// Returns null when a fee line already covers the company.
export function classifyOutsideWork(input: { hasActiveService: boolean; hasActiveFeeLine: boolean }): OutsideAction | null {
  if (input.hasActiveFeeLine) return null;
  return input.hasActiveService ? "Add fee" : "Review";
}
