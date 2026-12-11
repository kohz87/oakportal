import type { HomeItem } from "@/server/home/home-item";

// The sentence under "Next step": what to do, so it does not repeat the hero's filing line.
export function plainBoxHint(item: HomeItem): string {
  switch (item.source) {
    case "overdue-request":
      return "Remind the client, or call them. Their documents are still missing.";
    case "attention-envelope":
      return item.declined ? "A signer declined. Open the envelope to see why and start a new one." : "It expired before everyone signed. Open the envelope and start a new one.";
    case "failed-envelope":
      return "Sending failed. Open the envelope and send it again.";
    case "pending-approval":
      return "Check what changed, then approve it or send it back.";
    case "overdue-task":
      return "Finish the task, or move its due date.";
    case "overdue-deadline":
    case "week-deadline":
      return item.nextAction?.hint ?? "File it, then mark the deadline done so it drops off this page.";
    default:
      return "Open it and take the next step.";
  }
}
