import type { ResponseQuestions } from "@/server/forms/asked/response-questions";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";

// What an export asks for: the scope, the list's filter words, the selected ids (for "selected"), and whether drafts go in.
export interface ExportRequest {
  scope: "all" | "filtered" | "selected";
  filter: ResponseFilter;
  ids: readonly string[];
  includeDrafts: boolean;
  /** The most responses to include (the export's limit unless a test sets a smaller one). */
  rowLimit?: number;
}

// One response as the export shows it. Answers are masked and names are the download names.
export interface ExportSubmission {
  reference: string;
  status: string;
  submittedAt: Date;
  respondentName: string | null;
  respondentEmail: string | null;
  tags: string[];
  attachmentNames: string[];
  answers: Record<string, unknown>;
  /** The questions as this response was asked them. */
  questions: ResponseQuestions;
  /** Download names by upload id and by file id, so an answer holding either one reads as the name. */
  uploadNames: Map<string, string>;
}

// One saved draft as the export shows it. Answers are masked here by the row builder.
export interface ExportDraft {
  savedAt: Date;
  respondentName: string | null;
  respondentEmail: string | null;
  attachmentNames: string[];
  metadata: unknown;
  answers: unknown;
  uploadNames: Map<string, string>;
}
