// Where a question is on its way to Score, read from the pageContext of its row: "sending" while the call is in flight,
// "failed" when Score did not take it, nothing once Score has taken it.
export type AskScoreDelivery = "sending" | "failed";

export function readAskScoreDelivery(pageContext: unknown): AskScoreDelivery | null {
  if (typeof pageContext !== "object" || pageContext === null || Array.isArray(pageContext)) return null;
  const value = (pageContext as Record<string, unknown>).delivery;
  return value === "sending" || value === "failed" ? value : null;
}
