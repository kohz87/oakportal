import type { PipelineStatus } from "@/generated/prisma/client";
import { QUEUE_STATUS_GROUPS } from "./vault-status-groups";
import type { FinancialReviewStatus } from "./financial/financial-types";

const LABEL_BY_GROUP = {
  queued: "Queued",
  processing: "Processing",
  review: "Pending review",
  filed: "Filed, not read",
  failed: "Failed",
} as const;

// The queue wording for a pipeline state, as the mockup shows it. A file that would wait for review but whose financial
// reading is approved reads "Approved".
export function queueStatusLabel(status: PipelineStatus, financialStatus?: FinancialReviewStatus | null): string {
  if (financialStatus === "APPROVED" && (QUEUE_STATUS_GROUPS.review as readonly PipelineStatus[]).includes(status)) return "Approved";
  if (status === "SPLIT_DONE") return "Split";
  for (const key of Object.keys(QUEUE_STATUS_GROUPS) as (keyof typeof QUEUE_STATUS_GROUPS)[]) {
    if ((QUEUE_STATUS_GROUPS[key] as readonly PipelineStatus[]).includes(status)) return LABEL_BY_GROUP[key];
  }
  return "Queued";
}
