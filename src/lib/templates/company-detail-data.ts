import { countNoun } from "@/lib/labels/count-noun";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { CompanyDetailSnapshot } from "./build-template-data-types";
import { dateText } from "./date-text";
import { formatPatternDate } from "./oak-doc/format-pattern-date";

// The record details a template can print. Directors' fees are the total of one year only: the year the document is about (documentYearEnd),
// else the company's latest. A year with no entry is null, so it shows as missing; another year's amount is never used.
export function companyDetailData(details: CompanyDetailSnapshot | undefined, documentYearEnd?: string | null): Record<string, unknown> {
  const yearEnd = documentYearEnd === undefined ? details?.latestYearEnd : documentYearEnd;
  const fees = yearEnd ? details?.directorsFees.find((entry) => entry.yearEnd === yearEnd) : undefined;
  const classes = (details?.shareClasses ?? []).map(
    (line) => humanizeEnum(line.shareClass) + ": " + countNoun(Number(line.shares), "share").replace(/^\d+/, line.shares.toLocaleString("en-SG")) + " (" + formatMoneyCents(line.cents, line.currency) + ")",
  );
  return {
    gstNumber: details?.gstNumber ?? null,
    gstRegistrationDate: dateText(details?.gstRegistrationDate ?? null),
    primaryActivity: details?.primaryActivity ?? null,
    secondaryActivity: details?.secondaryActivity ?? null,
    auditorName: details?.auditorName ?? null,
    auditorAddress: details?.auditorAddress ?? null,
    address: details?.address ?? null,
    firstFinancialYearEnd: details?.firstYearEnd ? (formatPatternDate(details.firstYearEnd) ?? null) : null,
    shareClasses: classes.length > 0 ? classes.join("; ") : null,
    directorsFees: fees ? formatMoneyCents(fees.cents, fees.currency) : null,
  };
}
