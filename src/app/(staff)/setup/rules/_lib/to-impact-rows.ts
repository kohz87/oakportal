import { shortCompanyName } from "@/lib/labels/short-company-name";
import { formatDate } from "@/lib/time/format";
import { periodLabel } from "@/app/(staff)/deadlines/_lib/period-label";

export type ImpactRowView = { id: string; companyName: string; period: string; due: string; unconfirmed: boolean };

type ImpactSourceRow = {
  id: string;
  companyName: string;
  periodKey: string | null;
  yearOfAssessment: number | null;
  dueDay: string;
  unconfirmed: boolean;
};

// The text the Preview impact modal shows for each open deadline: the company, its period ("YA 2026"), and the due date.
export function toImpactRows(rows: readonly ImpactSourceRow[], ruleCode: string): ImpactRowView[] {
  return rows.map((row) => ({
    id: row.id,
    companyName: shortCompanyName(row.companyName),
    period: periodLabel(row.periodKey, row.yearOfAssessment, ruleCode),
    due: formatDate(new Date(row.dueDay + "T00:00:00.000Z")),
    unconfirmed: row.unconfirmed,
  }));
}
