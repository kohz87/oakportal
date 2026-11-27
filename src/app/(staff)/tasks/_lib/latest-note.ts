import { formatDate } from "@/lib/time/format";

export type LatestNoteInput = {
  status: string;
  failureReason: string | null;
  stageName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// The "Latest" column: one line on where the task stands now.
export function latestNote(task: LatestNoteInput): string {
  switch (task.status) {
    case "FAILED":
      return task.failureReason ?? "Failed";
    case "WAITING_ON_CLIENT":
      return "Waiting on the client";
    case "PAUSED":
      return "Paused";
    case "COMPLETED":
      return "Completed " + formatDate(task.updatedAt);
    case "CANCELLED":
      return "Cancelled " + formatDate(task.updatedAt);
    case "IN_PROGRESS":
      return task.stageName ? "Working on " + task.stageName : "In progress";
    default:
      return "Created " + formatDate(task.createdAt);
  }
}
