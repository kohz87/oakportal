import { isUnknownFormerNameDay } from "@/lib/companies/unknown-former-name-day";
import { dateText } from "@/lib/labels/date-text";

// The dates of a former name: "from to to". When the start is not known (it equals the end) it reads "until <date>"; when neither date is known, "date not recorded".
export function formerNamePeriodText(name: { effectiveFrom: Date | string; effectiveTo: Date | string | null }): string {
  if (isUnknownFormerNameDay(name.effectiveFrom) && isUnknownFormerNameDay(name.effectiveTo)) return "date not recorded";
  const from = dateText(name.effectiveFrom);
  if (!name.effectiveTo) return from + " to now";
  const to = dateText(name.effectiveTo);
  return from === to ? "until " + to : from + " to " + to;
}
