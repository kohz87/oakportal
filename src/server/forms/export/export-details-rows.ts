import type { ResponseFilter, ResponseStatusFilter } from "@/server/forms/responses/response-filter";
import { countNoun } from "@/lib/labels/count-noun";
import { formatDateTime } from "@/lib/time/format-date-time";

export interface ExportDetailsInput {
  formTitle: string;
  exportedAt: Date;
  exportedBy: string;
  scope: "all" | "filtered" | "selected";
  filter: ResponseFilter;
  selectedCount: number;
  responses: number;
  /** How many responses matched in all (more than responses when the export was cut at the limit). */
  matched: number;
  limit: number;
  drafts: number;
  includeDrafts: boolean;
  /** Responses with no stored wording on a form that was changed after they were sent. */
  wordingUnknown: number;
}

const STATUS_WORDS: Record<ResponseStatusFilter, string> = {
  all: "All",
  new: "New",
  needs_follow_up: "Needs follow-up",
  reviewed: "Reviewed",
  archived: "Archived",
  flagged: "Flagged",
  intake: "Sent to intake",
};

const SCOPE_WORDS: Record<ExportDetailsInput["scope"], string> = {
  all: "All responses",
  filtered: "Current filters",
  selected: "Selected responses",
};

// The Property and Value rows of the Export details sheet (the header row is added by the caller). Day keys read day first; no ids.
export function exportDetailsRows(input: ExportDetailsInput): string[][] {
  const dayWord = (key: string | null): string =>
    key === null
      ? ""
      : new Date(key + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" });
  return [
    ["Form title", input.formTitle],
    ["Exported at", formatDateTime(input.exportedAt)],
    ["Exported by", input.exportedBy],
    ["Scope", SCOPE_WORDS[input.scope]],
    ["Status filter", STATUS_WORDS[input.filter.status]],
    ["Search", input.filter.q],
    ["Tags included", input.filter.tags.join(", ")],
    ["Tags excluded", input.filter.notTags.join(", ")],
    ["From", dayWord(input.filter.from)],
    ["To", dayWord(input.filter.to)],
    ["Selected count", String(input.selectedCount)],
    ["Responses exported", input.matched > input.responses ? input.responses + " of " + input.matched : String(input.responses)],
    ...(input.matched > input.responses
      ? [["Note", "An export holds at most " + input.limit + " responses, newest first. Choose a date range to export the rest."]]
      : []),
    ...(input.wordingUnknown > 0
      ? [["Question wording", countNoun(input.wordingUnknown, "response") + " may stand under newer wording than was answered: questions may have been edited after these answers."]]
      : []),
    ["Drafts exported", input.includeDrafts ? String(input.drafts) : "Not included"],
  ];
}
