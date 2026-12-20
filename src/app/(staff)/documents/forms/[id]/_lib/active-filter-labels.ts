import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { filterDateText } from "./filter-date-text";
import { RESPONSE_STATUS_WORDS } from "./response-status-words";

// The filters that are on, as plain words, so an empty result names them ("the status “Reviewed”", "the tag “VIP”", "the dates from 1 Dec 2026").
export function activeFilterLabels(filter: ResponseFilter): string[] {
  const labels: string[] = [];
  if (filter.status !== "all") labels.push("the status “" + RESPONSE_STATUS_WORDS[filter.status] + "”");
  for (const tag of filter.tags) labels.push("the tag “" + tag + "”");
  for (const tag of filter.notTags) labels.push("no tag “" + tag + "”");
  if (filter.from && filter.to) labels.push("the dates " + filterDateText(filter.from) + " to " + filterDateText(filter.to));
  else if (filter.from) labels.push("the dates from " + filterDateText(filter.from));
  else if (filter.to) labels.push("the dates up to " + filterDateText(filter.to));
  return labels;
}
