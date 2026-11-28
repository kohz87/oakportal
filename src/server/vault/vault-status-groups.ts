import type { PipelineStatus } from "@/generated/prisma/client";

// Queue filters. Each one is a set of pipeline states; "duplicates" is a duplicate flag instead and "approved" means the financial reading is approved.
export const QUEUE_STATUS_GROUPS = {
  queued: ["UPLOADED", "QUEUED"],
  processing: ["PROCESSING", "SPLIT_PENDING", "SPLIT_DONE"],
  review: ["EXTRACTION_DONE"],
  filed: ["FILED_NOT_READ"],
  failed: ["FAILED_RETRYABLE", "FAILED_PERMANENT", "DEAD_LETTER"],
} as const satisfies Record<string, readonly PipelineStatus[]>;

export type QueueStatusKey = keyof typeof QUEUE_STATUS_GROUPS;

export const STATUS_FILTER_KEYS = ["all", "queued", "processing", "review", "filed", "failed", "duplicates", "approved"] as const;
export type StatusFilterKey = (typeof STATUS_FILTER_KEYS)[number];
