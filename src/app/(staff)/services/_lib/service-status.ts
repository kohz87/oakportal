import type { StatusView } from "./status-view";

// The word and colour for a service's status.
export function serviceStatusView(status: string): StatusView {
  if (status === "ACTIVE") return { label: "Active", tone: "green" };
  if (status === "PAUSED") return { label: "Paused", tone: "amber" };
  if (status === "ENDED") return { label: "Ended", tone: "grey" };
  return { label: status, tone: "grey" };
}
