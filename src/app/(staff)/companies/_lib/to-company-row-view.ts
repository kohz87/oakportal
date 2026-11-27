import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { CompanyListRow } from "../_components/CompanyTable";

export type CompanyRowView = CompanyListRow & {
  // A placeholder column key for the selection checkbox.
  select: string;
  paidUpCapital: string;
};

// One list row as the table shows it: the paid-up capital as "S$1,000.00" (or a dash when none is recorded).
export function toCompanyRowView(row: CompanyListRow): CompanyRowView {
  return {
    ...row,
    select: "",
    paidUpCapital:
      row.paidUpCapitalCents === null ? "—" : formatMoneyCents(row.paidUpCapitalCents, row.paidUpCapitalCurrency ?? "SGD"),
  };
}
