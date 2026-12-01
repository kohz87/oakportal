import { isoFromText } from "./iso-from-text";
import { OAK_DOC_DATE_TAGS } from "./oak-doc-scalar-sources";
import { singaporeIsoDate } from "./singapore-iso-date";

// The calendar date behind each date field, so a control can print it in its own pattern.
export function buildOakDocDates(input: {
  incorporationDate: Date | null;
  today: Date;
  master?: Readonly<Record<string, string>>;
}): Record<string, string> {
  const dates: Record<string, string> = {};
  const byTag: Record<string, Date | null> = { "company.incorporationDate": input.incorporationDate, "system.currentDate": input.today };
  for (const tag of OAK_DOC_DATE_TAGS) {
    const iso = singaporeIsoDate(byTag[tag] ?? null);
    if (iso) dates[tag] = iso;
  }
  const agreement = isoFromText(input.master?.["agreement.date"]);
  const effective = isoFromText(input.master?.["agreement.effectiveDate"]) ?? agreement;
  const resolution = isoFromText(input.master?.["resolution.date"]);
  if (resolution) dates["resolution.date"] = resolution;
  if (agreement) dates["agreement.agreementDate"] = agreement;
  if (effective) dates["agreement.effectiveDate"] = effective;
  return dates;
}
