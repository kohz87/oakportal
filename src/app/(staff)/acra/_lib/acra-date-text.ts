import { formatAcraDate } from "./format-acra-date";

// A stored ACRA date as "27 Nov 2013". "na" (not filed, not due) and a blank read as nothing.
export function acraDateText(value: string | null | undefined): string {
  return value?.trim().toLowerCase() === "na" ? "" : formatAcraDate(value);
}
