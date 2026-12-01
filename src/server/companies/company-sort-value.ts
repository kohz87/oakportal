import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { riskLabel } from "@/lib/labels/risk-label";
import { stageLabel } from "@/lib/labels/stage-label";
import type { CompanyListRowData } from "./to-company-list-row";

// What a list row sorts on under a column key: the words the table shows (not the stored codes), the year end as month then day, the capital in cents.
export function companySortValue(row: CompanyListRowData, key: string): unknown {
  switch (key) {
    case "stage":
      return stageLabel(row.stage);
    case "riskRating":
      return riskLabel(row.riskRating);
    case "status":
      return humanizeEnum(row.status);
    case "entityType":
      return humanizeEnum(row.entityType);
    case "financialYearEnd":
      return row.financialYearEnd.month && row.financialYearEnd.day ? row.financialYearEnd.month * 100 + row.financialYearEnd.day : null;
    case "incorporated":
      return row.incorporationDate;
    case "paidUpCapital":
      return row.paidUpCapitalCents;
    case "issuedCapital":
      return row.issuedCapitalCents;
    default:
      return (row as Record<string, unknown>)[key];
  }
}
