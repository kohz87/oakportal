import type { PipelineStatus } from "@/generated/prisma/client";
import { QUEUE_STATUS_GROUPS } from "./vault-status-groups";

const LABEL_BY_GROUP = {
  queued: "Queued",
  processing: "Processing",
  review: "Pending review",
  filed: "Filed, not read",
  failed: "Failed",
} as const;

// The queue wording for a pipeline state, as the mockup shows it.
export function queueStatusLabel(status: PipelineStatus): string {
  if (status === "SPLIT_DONE") return "Split";
  for (const key of Object.keys(QUEUE_STATUS_GROUPS) as (keyof typeof QUEUE_STATUS_GROUPS)[]) {
    if ((QUEUE_STATUS_GROUPS[key] as readonly PipelineStatus[]).includes(status)) return LABEL_BY_GROUP[key];
  }
  return "Queued";
}
