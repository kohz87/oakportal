import type { HomeItem } from "@/server/home/home-item";

// The button text for the plain Start here box, by where the item came from.
export function plainBoxLabel(item: HomeItem): string {
  switch (item.source) {
    case "overdue-request":
      return "Open the request";
    case "attention-envelope":
    case "failed-envelope":
      return "Open the envelope";
    case "pending-approval":
      return "Review";
    case "overdue-task":
      return "Open the task";
    case "overdue-deadline":
    case "week-deadline":
      return item.nextAction?.kind === "check_period" || item.nextAction?.kind === "record_status" ? item.nextAction.label : "Open the deadline";
    default:
      return "Open";
  }
}
