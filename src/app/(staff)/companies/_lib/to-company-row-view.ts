import { dateText } from "@/lib/labels/date-text";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { CompanyListRow } from "../_components/CompanyTable";

export type CompanyRowView = CompanyListRow & {
  // A placeholder column key for the selection checkbox.
  select: string;
  paidUpCapital: string;
  issuedCapital: string;
  incorporated: string;
};

// One list row as the table shows it: capital as "S$1,000.00" (or a dash when none is recorded), the incorporation date as "25 Nov 2026".
export function toCompanyRowView(row: CompanyListRow): CompanyRowView {
  return {
    ...row,
    select: "",
    paidUpCapital:
      row.paidUpCapitalCents === null ? "—" : formatMoneyCents(row.paidUpCapitalCents, row.paidUpCapitalCurrency ?? "SGD"),
    issuedCapital:
      row.issuedCapitalCents === null ? "—" : formatMoneyCents(row.issuedCapitalCents, row.issuedCapitalCurrency ?? "SGD"),
    incorporated: row.incorporationDate ? dateText(row.incorporationDate) : "—",
  };
}
