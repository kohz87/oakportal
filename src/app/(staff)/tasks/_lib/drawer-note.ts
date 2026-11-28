import { formatDate } from "@/lib/time/format";
import { latestNote, type LatestNoteInput } from "./latest-note";

// The line under the drawer's status pill. The pill already says "Waiting on client" or "Paused", so for those the line gives the
// reason for the state (the stage it stopped at and since when) instead of saying the status a second time.
export function drawerNote(task: LatestNoteInput): string {
  if (task.status === "WAITING_ON_CLIENT" || task.status === "PAUSED") {
    return (task.stageName ? "At " + task.stageName + ", since " : "Since ") + formatDate(task.updatedAt);
  }
  return latestNote(task);
}
