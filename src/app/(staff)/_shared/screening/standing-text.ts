import { dateText } from "@/lib/labels/date-text";
import type { ScreeningStatus } from "@/server/contacts/screening/screening-status";
import type { SubjectView } from "@/server/screening/get-screening-overview";

type Facts = Pick<SubjectView, "matchCount" | "progress" | "failure"> & { status: ScreeningStatus | string; checkedOn: string | Date | null };

// What a row of the Screening tab says of one name: the word on its pill and the line under it. A search without a result reads "No result", but never hides a possible match or a match.
export function standingText(about: string, { status, checkedOn, matchCount, progress, failure }: Facts): { pill: string; line: string } {
  const isFound = status === "Possible match" || status === "Match";
  const isWithout = failure !== null && failure.isSearched && !isFound;
  const parts = [about];
  if (checkedOn && !isWithout) parts.push("last screened " + dateText(checkedOn));
  if (status === "Possible match") parts.push((matchCount > 1 ? matchCount + " possible matches, " : "") + "nobody has decided yet");
  if (failure && !progress) parts.push(isWithout ? failure.reason + " This is not a clear result." : failure.isSearched ? "The last check gave no result: " + failure.reason : "Not checked: " + failure.reason);
  return { pill: isWithout ? "No result" : status, line: parts.join(" · ") };
}
