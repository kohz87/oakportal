import { MONTHS } from "@/lib/time/format-constants";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { asRecord } from "./as-record";

// The financial year end ("31 Dec") and the paid-up capital ("1,000 shares, S$1,000.00") of a proposed company, which are stored as groups.
// Null for anything else.
export function formatNewCompanyValue(fieldKey: string, value: unknown): string | null {
  const record = asRecord(value);
  if (!record) return null;
  if (fieldKey === "newCompany.financialYearEnd") {
    const month = MONTHS[Number(record.month) - 1];
    return month ? String(record.day) + " " + month : null;
  }
  if (fieldKey === "newCompany.paidUpCapital" && /^\d{1,15}$/.test(String(record.totalValueCents))) {
    const count = String(record.numberOfShares);
    const shares = /^\d+$/.test(count) ? count.replace(/\B(?=(\d{3})+$)/g, ",") : count;
    const currency = typeof record.currency === "string" ? record.currency : "SGD";
    return shares + " shares, " + formatMoneyCents(Number(record.totalValueCents), currency);
  }
  return null;
}
