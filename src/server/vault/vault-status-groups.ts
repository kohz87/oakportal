import type { PipelineStatus } from "@/generated/prisma/client";

// Queue filters. Each one is a set of pipeline states; "duplicates" is a duplicate flag instead and "approved" means the financial reading is approved.
export const QUEUE_STATUS_GROUPS = {
  queued: ["UPLOADED", "QUEUED"],
  processing: ["PROCESSING", "SPLIT_PENDING", "SPLIT_DONE"],
  review: ["EXTRACTION_DONE"],
  filed: ["FILED_NOT_READ"],
  failed: ["FAILED_RETRYABLE", "FAILED_PERMANENT", "DEAD_LETTER"],
} as const satisfies Record<string, readonly PipelineStatus[]>;

// A document with no processing record (nothing left to extract) counts, lists and opens as this state: the state the
// record gets when it is created on first open (see filedCopyProcessingData). One source for the tiles, the filter, the row and the file page.
export const NO_RECORD_PIPELINE_STATUS: PipelineStatus = "EXTRACTION_DONE";

export type QueueStatusKey = keyof typeof QUEUE_STATUS_GROUPS;

export const STATUS_FILTER_KEYS = ["all", "queued", "processing", "review", "filed", "failed", "duplicates", "approved"] as const;
export type StatusFilterKey = (typeof STATUS_FILTER_KEYS)[number];
