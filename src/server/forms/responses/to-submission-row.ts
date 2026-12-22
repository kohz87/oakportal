import type { FormField } from "@/generated/prisma/client";
import { maskedAnswerRecord } from "@/server/forms/export/masked-answer-record";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { answerCellText } from "./answer-cell-text";
import { deriveResponseStatus, type ResponseStatus } from "@/server/forms/derive-response-status";
import { readResponseTags } from "./read-response-tags";
import { readReviewState } from "./read-review-state";
import { aiReviewStatusText, type AiReviewTone } from "@/server/forms/ai-review-status-text";
import { readAiReview } from "@/server/forms/read-ai-review";
import type { ReviewStatus } from "./review-status";
import { responseReference } from "./response-reference";

export interface SubmissionRowInput {
  row: {
    id: string;
    answers: unknown;
    metadata: unknown;
    hasUnresolvedAiWarning: boolean;
  };
  sentToIntake: boolean;
  /** The question keys shown as answer columns, in order. */
  columns: readonly { key: string; field: FormField }[];
  fields: readonly FormField[];
  /** The files of the response. `name` is the download name, not yet masked. */
  attachments: readonly { uploadId: string; fileId: string; name: string; sizeBytes?: number }[];
}

// The fields of one response row in a list. The caller adds the company and respondent columns, which need its own lookups.
export interface SubmissionRowFields {
  reference: string;
  reviewStatus: ReviewStatus;
  status: ResponseStatus;
  flagged: boolean;
  /** The status of this response's own AI review, in the words its page uses. */
  aiReview: { text: string; tone: AiReviewTone };
  tags: string[];
  attachments: { uploadId: string; name: string; sizeBytes: number | null }[];
  cells: Record<string, string>;
}

// Builds the list fields of one response. Answers and file names are masked here, so nothing unmasked reaches the page.
export function toSubmissionRow(input: SubmissionRowInput): SubmissionRowFields {
  const review = readReviewState(input.row.metadata);
  const flagged = input.row.hasUnresolvedAiWarning;
  const answers = maskedAnswerRecord(input.row.answers, input.fields);
  const attachments = input.attachments.map((file) => ({ uploadId: file.uploadId, name: maskIdText(file.name), sizeBytes: file.sizeBytes ?? null }));
  const uploadNames = new Map<string, string>();
  for (const file of input.attachments) {
    uploadNames.set(file.uploadId, maskIdText(file.name));
    uploadNames.set(file.fileId, maskIdText(file.name));
  }
  const cells: Record<string, string> = {};
  for (const column of input.columns) {
    cells[column.key] = answerCellText(column.field, answers[column.key], input.fields, uploadNames, undefined, answers);
  }
  return {
    reference: responseReference(input.row.id),
    reviewStatus: review.status,
    status: deriveResponseStatus({ review: review.status, flagged, sentToIntake: input.sentToIntake }),
    flagged,
    aiReview: aiReviewStatusText(readAiReview(input.row.metadata), flagged),
    tags: readResponseTags(input.row.metadata),
    attachments,
    cells,
  };
}
