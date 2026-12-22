import { responseCompanyLabel } from "../../_lib/response-company-label";
import type { DraftTableRow } from "./with-draft-times";

// The columns of the saved drafts table that sort it (the table column keys, so also the ?sort= values).
export const DRAFT_SORT_KEYS = ["respondentEmail", "companyName", "progress", "lastSavedText", "expiresText"] as const;

// The value a draft has under a sort key: the words shown for names, the moment itself for the two dates, the percent for progress.
export function draftSortValue(row: DraftTableRow, key: string): unknown {
  if (key === "lastSavedText") return row.lastSavedAtMs;
  if (key === "expiresText") return row.expiresAtMs;
  if (key === "respondentEmail") return row.respondentName ?? row.respondentEmail ?? "Unnamed respondent";
  if (key === "companyName") return responseCompanyLabel(row.companyName);
  return (row as unknown as Record<string, unknown>)[key];
}
