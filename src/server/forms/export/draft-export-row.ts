import type { FormField } from "@/generated/prisma/client";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { formatDateTime } from "@/lib/time/format-date-time";
import { maskedAnswerRecord } from "./masked-answer-record";
import { answerCellText } from "@/server/forms/responses/answer-cell-text";

const EXCEL_CELL_LIMIT = 32767;

export interface DraftExportRowInput {
  draft: {
    savedAt: Date;
    respondentName: string | null;
    respondentEmail: string | null;
    attachmentNames: string[];
    metadata: unknown;
  };
  /** The stored answers. Masked here, like the response rows. */
  answers: unknown;
  columns: readonly { key: string; label: string }[];
  fields: readonly FormField[];
  uploadNames: ReadonlyMap<string, string>;
}

// One row of the Drafts sheet: saved time, respondent, email, attachment count and names, the question cells, then the locale the
// respondent used (from metadata.locale, or blank).
export function draftExportRow(input: DraftExportRowInput): string[] {
  const { draft } = input;
  const answers = maskedAnswerRecord(input.answers, input.fields);
  const names = draft.attachmentNames.map((name) => maskIdText(name));
  const cells = input.columns.map((column) => {
    const field = input.fields.find((candidate) => candidate.key === column.key);
    return field ? answerCellText(field, answers[column.key], input.fields, input.uploadNames, EXCEL_CELL_LIMIT, answers) : "";
  });
  const metadata = draft.metadata !== null && typeof draft.metadata === "object" && !Array.isArray(draft.metadata) ? (draft.metadata as Record<string, unknown>) : {};
  const locale = typeof metadata.locale === "string" ? metadata.locale : "";
  return [
    formatDateTime(draft.savedAt),
    maskIdText(draft.respondentName ?? ""),
    maskIdText(draft.respondentEmail ?? ""),
    String(names.length),
    names.join("\n"),
    ...cells,
    locale,
  ];
}
