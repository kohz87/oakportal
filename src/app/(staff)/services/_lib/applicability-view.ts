import type { StatusView } from "./status-view";

// The word and colour for a rule's applicability on one service.
export function applicabilityView(state: string): StatusView {
  if (state === "APPLICABLE") return { label: "Applicable", tone: "green" };
  if (state === "MISSING_INPUT") return { label: "Missing input", tone: "amber" };
  if (state === "NOT_APPLICABLE") return { label: "Not applicable", tone: "grey" };
  return { label: state, tone: "grey" };
}
