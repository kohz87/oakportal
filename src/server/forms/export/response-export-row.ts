import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { ResponseQuestions } from "@/server/forms/asked/response-questions";
import { sameWording } from "@/server/forms/asked/same-wording";
import type { ExportColumn } from "./export-columns";
import { answerCellText } from "@/server/forms/responses/answer-cell-text";

const EXCEL_CELL_LIMIT = 32767;

export interface ResponseExportRowInput {
  row: {
    reference: string;
    status: string;
    submittedAt: Date;
    respondentName: string | null;
    respondentEmail: string | null;
    tags: string[];
    attachmentNames: string[];
  };
  /** The answers, already masked by the caller. */
  answers: Record<string, unknown>;
  columns: readonly ExportColumn[];
  questions: ResponseQuestions;
  uploadNames: ReadonlyMap<string, string>;
}

// One row of the Responses sheet: reference, status, submitted time, respondent, email, tags, attachment count and names, then one cell per
// question column, filled only when the response was asked that question in the column's wording. ID numbers in names and emails are masked as they are on screen.
export function responseExportRow(input: ResponseExportRowInput): string[] {
  const { row } = input;
  const names = row.attachmentNames.map((name) => maskIdText(name));
  const cells = input.columns.map((column) => {
    const list = column.removed ? input.questions.removed : input.questions.fields;
    const field = list.find((candidate) => candidate.key === column.key && sameWording(candidate.label, column.asked));
    return field ? answerCellText(field, input.answers[column.key], list, input.uploadNames, EXCEL_CELL_LIMIT, input.answers) : "";
  });
  return [
    row.reference,
    row.status,
    formatDateTime(row.submittedAt),
    maskIdText(row.respondentName ?? ""),
    maskIdText(row.respondentEmail ?? ""),
    row.tags.join(", "),
    String(names.length),
    names.join("\n"),
    ...cells,
  ];
}
